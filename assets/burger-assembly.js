(() => {
  const canvas = document.querySelector('[data-burger-assembly]');
  const nameLabel = document.querySelector('[data-burger-name]');
  if (!canvas) return;

  const context = canvas.getContext('2d', { alpha: true });
  const assetBase = new URL('./burger/', document.currentScript.src);
  const pieces = [
    { src: 'bottom-bun.webp', from: { x: 148, y: 1262, w: 957 }, to: { x: 6, y: 968, w: 1268 }, delay: 0 },
    { src: 'patty.webp', from: { x: 169, y: 1027, w: 929 }, to: { x: 30, y: 758, w: 1220 }, delay: 0.12 },
    { src: 'cheese.webp', from: { x: 187, y: 731, w: 894 }, to: { x: 52, y: 636, w: 1175 }, delay: 0.24 },
    { src: 'lettuce.webp', from: { x: 141, y: 571, w: 991 }, to: { x: 30, y: 650, w: 1220 }, delay: 0.36 },
    { src: 'tomato.webp', from: { x: 204, y: 344, w: 858 }, to: { x: 120, y: 510, w: 1040 }, delay: 0.48 },
    { src: 'top-bun.webp', from: { x: 172, y: -24, w: 928 }, to: { x: 15, y: 199, w: 1250 }, delay: 0.60 }
  ];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timingScale = 2.5 / 1.85;
  let images = [];
  let timeline;

  const imageHeight = (image, width) => width * image.naturalHeight / image.naturalWidth;

  function draw() {
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    pieces.forEach((piece, index) => {
      const pose = piece.pose;
      const image = images[index];
      if (!image || !pose) return;
      const width = piece.to.w * pose.scale;
      const height = imageHeight(image, width);
      context.save();
      context.translate(pose.x, pose.y);
      context.rotate(pose.rotation * Math.PI / 180);
      context.shadowColor = 'rgba(38, 23, 15, 0.28)';
      context.shadowBlur = 24 * pose.scale;
      context.shadowOffsetY = 14 * pose.scale;
      context.drawImage(image, -width / 2, -height / 2, width, height);
      context.restore();
    });
  }

  function buildTimeline() {
    pieces.forEach((piece, index) => {
      const image = images[index];
      const fromHeight = imageHeight(image, piece.from.w);
      const toHeight = imageHeight(image, piece.to.w);
      piece.pose = {
        x: piece.from.x + piece.from.w / 2,
        y: piece.from.y + fromHeight / 2,
        scale: piece.from.w / piece.to.w,
        rotation: 0
      };
      piece.target = {
        x: piece.to.x + piece.to.w / 2,
        y: piece.to.y + toHeight / 2
      };
    });

    timeline = gsap.timeline({
      paused: reducedMotion,
      onUpdate: draw,
      onComplete: () => { draw(); if (nameLabel) nameLabel.hidden = false; },
      ...(!reducedMotion && {
        scrollTrigger: {
          trigger: canvas.closest('.day-feature'),
          start: 'top top',
          toggleActions: 'play none none none',
          once: true
        }
      })
    });
    pieces.forEach(piece => {
      const start = piece.delay * timingScale;
      const landing = (piece.delay + 1.05) * timingScale;
      timeline.to(piece.pose, {
        x: piece.target.x,
        y: piece.target.y - 16,
        scale: 1,
        rotation: piece.delay ? (piece.delay % 0.24 ? 1.4 : -1.4) : 0,
        duration: 1.05 * timingScale,
        ease: 'power3.inOut'
      }, start);
      timeline.to(piece.pose, {
        y: piece.target.y,
        rotation: 0,
        duration: 0.2 * timingScale,
        ease: 'power2.out'
      }, landing);
    });
  }

  Promise.all(pieces.map(piece => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Image introuvable : ${piece.src}`));
    image.src = new URL(piece.src, assetBase).href;
  }))).then(loaded => {
    if (!window.gsap || !window.ScrollTrigger) throw new Error('GSAP ou ScrollTrigger n’a pas pu être chargé.');
    gsap.registerPlugin(ScrollTrigger);
    images = loaded;
    buildTimeline();
    draw();
    if (reducedMotion) {
      timeline.progress(1);
      draw();
      if (nameLabel) nameLabel.hidden = false;
    } else ScrollTrigger.refresh();
  }).catch(error => {
    console.error(error);
    if (nameLabel) nameLabel.hidden = false;
    canvas.setAttribute('aria-label', 'Le burger animé ne peut pas être chargé.');
  });

})();
