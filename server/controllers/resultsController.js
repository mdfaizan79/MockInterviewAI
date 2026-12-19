import TestSession from '../models/TestSession.js'
import { ownsSession } from '../middleware/auth.js'
import logger from '../utils/logger.js'

// @desc  Get full results for a session
// @route GET /api/results/:sessionId
export const getResults = async (req, res) => {
  try {
    const session = await TestSession.findById(req.params.sessionId)
    if (!session) return res.status(404).json({ success: false, message: 'Session not found' })

    if (!ownsSession(session, req.user)) {
      return res.status(403).json({ success: false, message: 'This result belongs to another account.' })
    }

    if (session.status === 'failed') {
      return res.json({
        success: true,
        status: 'failed',
        message: session.evaluationError || 'The evaluation failed. Please start a new interview.',
      })
    }

    if (session.status !== 'evaluated' || !session.results) {
      return res.json({ success: true, status: session.status, message: 'Still evaluating…' })
    }

    const questionResults = session.results.questionResults || []
    const userAnswers = session.userAnswers || []

    // Build full Q&A review with answers and explanations
    const questionReview = (session.questions || []).map((q) => {
      const qResult = questionResults.find(r => r.questionId === q.id)
      const userAns = userAnswers.find(a => a.questionId === q.id)
      return {
        id:               q.id,
        question:         q.question,
        type:             q.type,
        tech:             q.tech,
        difficulty:       q.difficulty,
        options:          q.options,
        correctAnswer:    q.correctAnswer,
        userAnswer:       userAns?.answer || null,
        timeTaken:        userAns?.timeTaken || 0,
        flagged:          userAns?.flagged || false,
        correct:          qResult?.correct || false,
        partialScore:     qResult?.partialScore || 0,
        aiEvaluation:     qResult?.aiEvaluation || null,
        proofSkill:       q.proofSkill || null,
        proofDepth:       q.proofDepth || null,
        explanation:      q.explanation,
        whyOthersWrong:   q.whyOthersWrong,
        realWorldContext: q.realWorldContext,
        topicsToStudy:    q.topicsToStudy,
        resources:        q.resources,
      }
    })

    res.json({
      success: true,
      status: 'evaluated',
      session: {
        _id:             session._id,
        candidateName:   session.candidateName,
        candidateExp:    session.candidateExp,
        selectedStacks:  session.selectedStacks,
        proofSkills:     session.proofSkills || [],
        level:           session.level,
        questionCount:   session.questionCount,
        createdAt:       session.createdAt,
        submittedAt:     session.submittedAt,
        evaluatedAt:     session.evaluatedAt,
        savedToAccount:  Boolean(session.user),
      },
      results:         session.results,
      skillProofs:     session.results.skillProofs || [],
      questions:       questionReview,
      improvementPlan: session.improvementPlan,
      badges:          session.badges || [],
    })
  } catch (error) {
    logger.error({ err: { message: error?.message, name: error?.name } }, 'Results fetch failed')
    res.status(500).json({ success: false, message: 'Failed to load results' })
  }
}
