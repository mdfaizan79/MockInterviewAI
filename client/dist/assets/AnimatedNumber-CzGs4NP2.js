import{c as A,j as F}from"./index-UmXjdchd.js";import{r,j as S}from"./motion-B9EW1Q0x.js";/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const I=A("Star",[["polygon",{points:"12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2",key:"8f66p6"}]]);function M({value:t=0,duration:a=1200,decimals:u=0,prefix:d="",suffix:f="",className:R="",as:h="span"}){const s=F(),[x,n]=r.useState(s?t:0),m=r.useRef(null),p=r.useRef(!1);return r.useEffect(()=>{const b=m.current;if(!b)return;const o=Number(t)||0;if(s){n(o);return}const g=()=>{if(p.current)return;p.current=!0;const i=performance.now(),e=j=>{const l=Math.min(1,(j-i)/a),y=1-Math.pow(1-l,3);n(o*y),l<1?requestAnimationFrame(e):n(o)};requestAnimationFrame(e)},c=new IntersectionObserver(i=>{var e;(e=i[0])!=null&&e.isIntersecting&&(g(),c.disconnect())},{threshold:.2});return c.observe(b),()=>c.disconnect()},[t,a,s]),S.jsxs(h,{ref:m,className:R,"aria-label":`${d}${Number(t).toFixed(u)}${f}`,children:[d,x.toFixed(u),f]})}export{M as A,I as S};
