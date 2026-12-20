import test from 'node:test'
import assert from 'node:assert/strict'
import net from 'node:net'

const startFakeSmtp = () => new Promise((resolve, reject) => {
  const server = net.createServer((socket) => {
    socket.setEncoding('utf8')
    socket.write('220 localhost ESMTP\r\n')
    let buffer = ''
    let inData = false

    socket.on('data', (chunk) => {
      buffer += chunk
      let newline = buffer.indexOf('\r\n')
      while (newline !== -1) {
        const line = buffer.slice(0, newline)
        buffer = buffer.slice(newline + 2)
        newline = buffer.indexOf('\r\n')

        if (inData) {
          if (line === '.') {
            inData = false
            socket.write('250 2.0.0 queued\r\n')
          }
          continue
        }

        const command = line.slice(0, 4).toUpperCase()
        if (command === 'EHLO' || command === 'HELO') {
          socket.write('250-localhost\r\n250 OK\r\n')
        } else if (command === 'MAIL' || command === 'RCPT' || command === 'RSET' || command === 'NOOP') {
          socket.write('250 2.1.0 OK\r\n')
        } else if (command === 'DATA') {
          inData = true
          socket.write('354 End data with <CR><LF>.<CR><LF>\r\n')
        } else if (command === 'QUIT') {
          socket.write('221 Bye\r\n')
          socket.end()
        } else {
          socket.write('250 OK\r\n')
        }
      }
    })
  })
  server.on('error', reject)
  server.listen(0, '127.0.0.1', () => resolve(server))
})

test('development email OTP reports dev only for the console fallback', async () => {
  process.env.NODE_ENV = 'development'
  process.env.SMS_PROVIDER = 'console'
  delete process.env.SMTP_HOST
  delete process.env.SMTP_USER
  delete process.env.SMTP_PASS
  delete process.env.MAIL_FROM

  const { deliverOtp, sendEmailOtp } = await import('../utils/otp.js')

  const fallback = await deliverOtp({ channel: 'email', identifier: 'user@example.com', otp: '123456' })
  assert.deepEqual(fallback, { dev: true, sentVia: 'console' })

  const smtp = await startFakeSmtp()
  try {
    const { port } = smtp.address()
    process.env.SMTP_HOST = '127.0.0.1'
    process.env.SMTP_PORT = String(port)

    const direct = await sendEmailOtp('user@example.com', '654321')
    assert.deepEqual(direct, { dev: false, sentVia: 'email' })

    const delivered = await deliverOtp({ channel: 'email', identifier: 'user@example.com', otp: '654321' })
    assert.deepEqual(delivered, { dev: false, sentVia: 'email' })
  } finally {
    await new Promise(resolve => smtp.close(resolve))
    delete process.env.SMTP_HOST
  }
})
