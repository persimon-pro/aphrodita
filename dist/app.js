const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = motionQuery.matches;
let lenis, paused = false;
const photoDialog = document.querySelector('#photo-dialog');
const menu = document.querySelector('#mobile-menu');
const menuButton = document.querySelector('.menu-toggle');
const motionButton = document.querySelector('.motion-toggle');
const heroVideo = document.querySelector('.hero-video');
let heroVisible = true;
const canAnimate = () => !motionQuery.matches && !paused;
const animateUI = (element, values, options = {}) => {
  if (!canAnimate() || !window.Motion) return null;
  return Motion.animate(element, values, {duration:.45,ease:[.16,1,.3,1],...options});
};
function unlock() { if (!photoDialog.open && !menu.open) lenis?.start(); }
document.querySelectorAll('[data-photo]').forEach(button => button.addEventListener('click', () => {
  const img = photoDialog.querySelector('img');
  img.src = button.dataset.photo;
  img.alt = button.querySelector('img').alt;
  photoDialog.showModal();
  document.body.classList.add('photo-open');
  lenis?.stop();
  animateUI(photoDialog,{opacity:[0,1],scale:[.96,1]});
}));
document.querySelector('.close').addEventListener('click', () => photoDialog.close());
photoDialog.addEventListener('click', e => { if (e.target === photoDialog) photoDialog.close(); });
photoDialog.addEventListener('close', () => { document.body.classList.remove('photo-open'); unlock(); });
let menuAnimation, closing = false;
menuButton.addEventListener('click', () => {
  if (menu.open) return;
  menu.showModal(); menuButton.setAttribute('aria-expanded','true');
  document.body.classList.add('menu-open'); lenis?.stop();
  menuAnimation = animateUI(menu,{x:['100%','0%'],opacity:[0,1]});
  animateUI(menu.querySelectorAll('nav a'),{y:[24,0],opacity:[0,1]},{delay:window.Motion?.stagger(.07),duration:.55});
});
async function closeMenu(target) {
  if (closing || !menu.open) return;
  closing = true; menuAnimation?.stop();
  const animation = animateUI(menu,{x:'100%',opacity:0},{duration:.25});
  if (animation) await animation;
  menu.close(); closing = false;
  if (target) requestAnimationFrame(() => {
    const section = document.querySelector(target);
    if (lenis) lenis.scrollTo(section); else section.scrollIntoView({behavior:canAnimate()?'smooth':'instant'});
    section.setAttribute('tabindex','-1'); section.focus({preventScroll:true});
  });
}
menu.querySelector('.menu-close').addEventListener('click', () => closeMenu());
menu.addEventListener('cancel', e => { e.preventDefault(); closeMenu(); });
menu.addEventListener('click', e => { if(e.target === menu) closeMenu(); });
menu.querySelectorAll('a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); closeMenu(a.getAttribute('href')); }));
menu.addEventListener('close', () => { menuButton.setAttribute('aria-expanded','false'); document.body.classList.remove('menu-open'); unlock(); });
matchMedia('(min-width:761px)').addEventListener('change', e => { if(e.matches && menu.open) closeMenu(); });

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    let tick;
    if(window.Lenis) {
      lenis = new Lenis({duration:1.15,anchors:true,smoothWheel:true});
      lenis.on('scroll',ScrollTrigger.update);
      tick = t => lenis?.raf(t*1000); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    }
    gsap.from('.portrait',{clipPath:'inset(0 0 100% 0)',duration:1.5,ease:'power4.inOut',clearProps:'clipPath'});
    gsap.from('.hero-copy>*',{y:40,opacity:0,duration:1.2,stagger:.13,delay:.3,ease:'power3.out',clearProps:'all'});
    gsap.from('.release-copy>*',{y:35,opacity:0,duration:.9,stagger:.12,scrollTrigger:{trigger:'.music',start:'top 80%',once:true},clearProps:'all'});
    const desktop = gsap.matchMedia();
    desktop.add('(min-width:761px)', () => {
      gsap.to('.portrait img',{yPercent:9,scale:1.06,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:1}});
      gsap.fromTo('.vinyl-wrap',{xPercent:-10},{xPercent:12,ease:'none',scrollTrigger:{trigger:'.music',start:'top bottom',end:'bottom top',scrub:1}});
      document.querySelectorAll('.photo-grid img').forEach(img => gsap.fromTo(img,{scale:1.13,yPercent:-3},{scale:1.04,yPercent:3,ease:'none',scrollTrigger:{trigger:img,start:'top bottom',end:'bottom top',scrub:1}}));
    });
    return () => { desktop.revert(); if(tick) gsap.ticker.remove(tick); lenis?.destroy(); lenis = null; };
  });
}
if(window.Motion) {
  Motion.hover('.button,.platforms a,.all-platforms,.menu-toggle', el => {
    if(!canAnimate()) return;
    Motion.animate(el,{x:5},{type:'spring',stiffness:250,damping:19});
    return () => Motion.animate(el,{x:0},{type:'spring',stiffness:220,damping:18});
  });
  Motion.press('.button,.menu-toggle,.menu-close', el => {
    if(!canAnimate()) return;
    Motion.animate(el,{scale:.97},{duration:.12});
    return () => Motion.animate(el,{scale:1},{type:'spring',stiffness:300,damping:18});
  });
}
function syncVideo() {
  if (canAnimate() && heroVisible && !document.hidden && !navigator.connection?.saveData) {
    if(!heroVideo.src) { heroVideo.src = heroVideo.dataset.src; heroVideo.load(); }
    heroVideo.play().then(() => heroVideo.classList.add('is-playing')).catch(() => {});
  } else heroVideo.pause();
}
new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; syncVideo(); }).observe(document.querySelector('.hero'));
document.addEventListener('visibilitychange',syncVideo);
motionButton.hidden = reduced;
motionButton.addEventListener('click', () => {
  paused = !paused;
  document.documentElement.classList.toggle('motion-paused',paused);
  motionButton.textContent = paused ? 'Включить анимацию' : 'Пауза анимации';
  motionButton.setAttribute('aria-pressed',String(paused));
  syncVideo(); document.dispatchEvent(new Event('site-motion-change'));
});
motionQuery.addEventListener('change', () => { motionButton.hidden = motionQuery.matches; syncVideo(); });
// Load the React Three Fiber island only near the release, keeping first paint light.
const sceneObserver = new IntersectionObserver(entries => {
  if(entries.some(e => e.isIntersecting)) {
    sceneObserver.disconnect();
    if(!reduced && !navigator.connection?.saveData) import('./scene.js').then(m => m.mountVinyl()).catch(() => {});
  }
},{rootMargin:'300px'});
sceneObserver.observe(document.querySelector('.release-art'));
