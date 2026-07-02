/* ============================================
   SkillAmber — Script (Enhanced Animations)
   ============================================ */

(function () {
  'use strict';

  /* ---------- Scroll Progress Bar ---------- */
  const progressBar = document.createElement('div');
  progressBar.className = 'scroll-progress';
  document.body.prepend(progressBar);

  function updateProgress() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? scrollTop / docHeight : 0;
    progressBar.style.transform = `scaleX(${progress})`;
  }

  /* ---------- Navbar blur on scroll ---------- */
  const nav = document.getElementById('nav');
  const onScroll = () => {
    nav.classList.toggle('is-scrolled', window.scrollY > 12);
    updateProgress();
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Mobile nav toggle ---------- */
  const navToggle = document.getElementById('navToggle');
  const navMobile = document.getElementById('navMobile');

  navToggle.addEventListener('click', () => {
    const isOpen = navMobile.classList.toggle('is-open');
    navToggle.classList.toggle('is-open', isOpen);
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });

  navMobile.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navMobile.classList.remove('is-open');
      navToggle.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });

  /* ---------- Smooth scroll for anchor links ---------- */
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (e) {
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  /* ---------- Hero Lightning WebGL Shader (ported from React Bits) ---------- */
  const lightningCanvas = document.getElementById('heroLightning');
  if (lightningCanvas) {
    // Lightning configuration — tuned for SkillAmber's amber brand
    const LIGHTNING_HUE = 40;        // Amber/gold hue (0-360)
    const LIGHTNING_SPEED = 0.6;     // Slower, more atmospheric
    const LIGHTNING_INTENSITY = 0.7; // Visible ambient glow
    const LIGHTNING_SIZE = 1;        // Bolt scale

    const resizeLightning = () => {
      lightningCanvas.width = lightningCanvas.clientWidth;
      lightningCanvas.height = lightningCanvas.clientHeight;
    };
    resizeLightning();
    window.addEventListener('resize', resizeLightning);

    const gl = lightningCanvas.getContext('webgl', { alpha: true, premultipliedAlpha: false });

    if (gl) {
      const vertexShaderSource = `
        attribute vec2 aPosition;
        void main() {
          gl_Position = vec4(aPosition, 0.0, 1.0);
        }
      `;

      const fragmentShaderSource = `
        precision mediump float;
        uniform vec2 iResolution;
        uniform float iTime;
        uniform float uHue;
        uniform float uXOffset;
        uniform float uSpeed;
        uniform float uIntensity;
        uniform float uSize;

        #define OCTAVE_COUNT 10

        vec3 hsv2rgb(vec3 c) {
            vec3 rgb = clamp(abs(mod(c.x * 6.0 + vec3(0.0,4.0,2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
            return c.z * mix(vec3(1.0), rgb, c.y);
        }

        float hash11(float p) {
            p = fract(p * .1031);
            p *= p + 33.33;
            p *= p + p;
            return fract(p);
        }

        float hash12(vec2 p) {
            vec3 p3 = fract(vec3(p.xyx) * .1031);
            p3 += dot(p3, p3.yzx + 33.33);
            return fract((p3.x + p3.y) * p3.z);
        }

        mat2 rotate2d(float theta) {
            float c = cos(theta);
            float s = sin(theta);
            return mat2(c, -s, s, c);
        }

        float noise(vec2 p) {
            vec2 ip = floor(p);
            vec2 fp = fract(p);
            float a = hash12(ip);
            float b = hash12(ip + vec2(1.0, 0.0));
            float c = hash12(ip + vec2(0.0, 1.0));
            float d = hash12(ip + vec2(1.0, 1.0));

            vec2 t = smoothstep(0.0, 1.0, fp);
            return mix(mix(a, b, t.x), mix(c, d, t.x), t.y);
        }

        float fbm(vec2 p) {
            float value = 0.0;
            float amplitude = 0.5;
            for (int i = 0; i < OCTAVE_COUNT; ++i) {
                value += amplitude * noise(p);
                p *= rotate2d(0.45);
                p *= 2.0;
                amplitude *= 0.5;
            }
            return value;
        }

        void mainImage( out vec4 fragColor, in vec2 fragCoord ) {
            vec2 uv = fragCoord / iResolution.xy;
            uv = 2.0 * uv - 1.0;
            uv.x *= iResolution.x / iResolution.y;
            uv.x += uXOffset;

            uv += 2.0 * fbm(uv * uSize + 0.8 * iTime * uSpeed) - 1.0;

            float dist = abs(uv.x);
            vec3 baseColor = hsv2rgb(vec3(uHue / 360.0, 0.7, 0.8));
            vec3 col = baseColor * pow(mix(0.0, 0.07, hash11(iTime * uSpeed)) / dist, 1.0) * uIntensity;
            col = pow(col, vec3(1.0));
            float a = clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0);
            fragColor = vec4(col, a);
        }

        void main() {
            mainImage(gl_FragColor, gl_FragCoord.xy);
        }
      `;

      const compileShader = (source, type) => {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          console.error('Lightning shader compile error:', gl.getShaderInfoLog(shader));
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      };

      const vertexShader = compileShader(vertexShaderSource, gl.VERTEX_SHADER);
      const fragmentShader = compileShader(fragmentShaderSource, gl.FRAGMENT_SHADER);

      if (vertexShader && fragmentShader) {
        const program = gl.createProgram();
        gl.attachShader(program, vertexShader);
        gl.attachShader(program, fragmentShader);
        gl.linkProgram(program);

        if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
          gl.useProgram(program);

          // Full-screen quad
          const vertices = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
          const vertexBuffer = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
          gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

          const aPosition = gl.getAttribLocation(program, 'aPosition');
          gl.enableVertexAttribArray(aPosition);
          gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);

          // Uniform locations
          const iResolutionLoc = gl.getUniformLocation(program, 'iResolution');
          const iTimeLoc = gl.getUniformLocation(program, 'iTime');
          const uHueLoc = gl.getUniformLocation(program, 'uHue');
          const uXOffsetLoc = gl.getUniformLocation(program, 'uXOffset');
          const uSpeedLoc = gl.getUniformLocation(program, 'uSpeed');
          const uIntensityLoc = gl.getUniformLocation(program, 'uIntensity');
          const uSizeLoc = gl.getUniformLocation(program, 'uSize');

          // Enable alpha blending
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

          const startTime = performance.now();

          const renderLightning = () => {
            resizeLightning();
            gl.viewport(0, 0, lightningCanvas.width, lightningCanvas.height);
            gl.uniform2f(iResolutionLoc, lightningCanvas.width, lightningCanvas.height);
            gl.uniform1f(iTimeLoc, (performance.now() - startTime) / 1000.0);
            gl.uniform1f(uHueLoc, LIGHTNING_HUE);
            
            // Adjust position dynamically depending on layout
            const currentOffset = 0.0;
            gl.uniform1f(uXOffsetLoc, currentOffset);
            
            gl.uniform1f(uSpeedLoc, LIGHTNING_SPEED);
            gl.uniform1f(uIntensityLoc, LIGHTNING_INTENSITY);
            gl.uniform1f(uSizeLoc, LIGHTNING_SIZE);
            gl.drawArrays(gl.TRIANGLES, 0, 6);
            requestAnimationFrame(renderLightning);
          };

          // Fade in the lightning effect
          requestAnimationFrame(() => {
            renderLightning();
            setTimeout(() => lightningCanvas.classList.add('is-active'), 100);
          });
        } else {
          console.error('Lightning program linking error:', gl.getProgramInfoLog(program));
        }
      }
    }
  }

  /* ---------- Hero Particle System (2D overlay) ---------- */
  const heroSection = document.querySelector('.hero');
  if (heroSection) {
    const canvas = document.createElement('canvas');
    canvas.id = 'heroParticles';
    heroSection.insertBefore(canvas, heroSection.firstChild);
    const ctx = canvas.getContext('2d');

    let particles = [];
    let mouseX = 0;
    let mouseY = 0;
    let animFrame;

    function resizeCanvas() {
      const rect = heroSection.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    }

    class Particle {
      constructor() {
        this.reset();
      }

      reset() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 2 + 0.5;
        this.speedX = (Math.random() - 0.5) * 0.4;
        this.speedY = (Math.random() - 0.5) * 0.4;
        this.opacity = Math.random() * 0.5 + 0.1;
        this.life = Math.random() * 200 + 100;
        this.maxLife = this.life;
      }

      update() {
        // Mouse repulsion
        const dx = this.x - mouseX;
        const dy = this.y - mouseY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 120 && dist > 0) {
          const force = (120 - dist) / 120;
          this.speedX += (dx / dist) * force * 0.15;
          this.speedY += (dy / dist) * force * 0.15;
        }

        // Damping
        this.speedX *= 0.98;
        this.speedY *= 0.98;

        this.x += this.speedX;
        this.y += this.speedY;
        this.life--;

        if (this.life <= 0 || this.x < -20 || this.x > canvas.width + 20 || this.y < -20 || this.y > canvas.height + 20) {
          this.reset();
        }
      }

      draw() {
        const fadeRatio = this.life / this.maxLife;
        const alpha = this.opacity * fadeRatio;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 176, 0, ${alpha})`;
        ctx.fill();
      }
    }

    function initParticles() {
      resizeCanvas();
      const count = Math.min(Math.floor(canvas.width * canvas.height / 8000), 80);
      particles = [];
      for (let i = 0; i < count; i++) {
        particles.push(new Particle());
      }
    }

    function drawConnections() {
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 100) {
            const alpha = (1 - dist / 100) * 0.08;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(255, 176, 0, ${alpha})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }
    }

    function animateParticles() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.update();
        p.draw();
      });
      drawConnections();
      animFrame = requestAnimationFrame(animateParticles);
    }

    heroSection.addEventListener('mousemove', (e) => {
      const rect = heroSection.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
    });

    heroSection.addEventListener('mouseleave', () => {
      mouseX = -999;
      mouseY = -999;
    });

    initParticles();
    animateParticles();

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        cancelAnimationFrame(animFrame);
        initParticles();
        animateParticles();
      }, 200);
    });
  }

  /* ---------- 3D Card Tilt Effect ---------- */
  const tiltCards = document.querySelectorAll('.card, .process__step');
  tiltCards.forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const rotateX = ((y - centerY) / centerY) * -4;
      const rotateY = ((x - centerX) / centerX) * 4;

      card.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-6px)`;
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });

  /* ---------- Cursor Glow on Sections ---------- */
  const sections = document.querySelectorAll('.section');
  sections.forEach((section) => {
    const glow = document.createElement('div');
    glow.className = 'section__cursor-glow';
    section.appendChild(glow);

    section.addEventListener('mousemove', (e) => {
      const rect = section.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      glow.style.left = x + 'px';
      glow.style.top = y + 'px';
    });
  });

  /* ---------- Magnetic Button Effect ---------- */
  const magneticBtns = document.querySelectorAll('.btn');
  magneticBtns.forEach((btn) => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      btn.style.transform = `translate(${x * 0.15}px, ${y * 0.15}px)`;
    });

    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });

  /* ---------- Scroll reveal via Intersection Observer (Enhanced) ---------- */
  const revealEls = document.querySelectorAll('.reveal');

  // Stagger children within the same grid/process/pillars group,
  // unless a transition-delay was already set inline (hero elements).
  const staggerGroups = document.querySelectorAll('.grid, .process, .vision__pillars');
  staggerGroups.forEach((group) => {
    const children = group.querySelectorAll('.reveal');
    children.forEach((child, i) => {
      if (!child.style.transitionDelay) {
        child.style.transitionDelay = `${Math.min(i * 0.1, 0.4)}s`;
      }
    });
  });

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -60px 0px' }
    );

    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- Parallax on glow elements ---------- */
  const heroGlow = document.querySelector('.hero__glow');
  const waitlistGlow = document.querySelector('.waitlist__glow');

  function parallax() {
    const scrollY = window.scrollY;
    if (heroGlow) {
      heroGlow.style.transform = `translateX(-65%) translateY(${scrollY * 0.12}px)`;
    }
    if (waitlistGlow) {
      const rect = waitlistGlow.parentElement.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        const offset = (window.innerHeight - rect.top) * 0.05;
        waitlistGlow.style.transform = `translateX(-50%) translateY(${offset}px)`;
      }
    }
  }

  window.addEventListener('scroll', parallax, { passive: true });

  /* ---------- Counter animation on section titles ---------- */
  const sectionTitles = document.querySelectorAll('.section__title');
  if ('IntersectionObserver' in window) {
    const titleObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.style.transition = 'opacity 1s var(--ease), transform 1s var(--ease), filter 1s var(--ease)';
            titleObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );
    sectionTitles.forEach((t) => titleObserver.observe(t));
  }

  /* ---------- Smooth hover sound-like feedback (vibration on click) ---------- */
  document.querySelectorAll('.btn--primary').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (navigator.vibrate) {
        navigator.vibrate(10);
      }
    });
  });

  /* ---------- Active nav link highlighting ---------- */
  const navLinks = document.querySelectorAll('.nav__links a');
  const observedSections = document.querySelectorAll('section[id]');

  if ('IntersectionObserver' in window) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id');
            navLinks.forEach((link) => {
              link.style.color = '';
              if (link.getAttribute('href') === `#${id}`) {
                link.style.color = 'var(--accent)';
              }
            });
          }
        });
      },
      { threshold: 0.3, rootMargin: '-72px 0px -50% 0px' }
    );
    observedSections.forEach((s) => navObserver.observe(s));
  }

  /* ---------- Waitlist form ---------- */
  const form = document.getElementById('waitlistForm');
  const emailInput = document.getElementById('waitlistEmail');
  const msgEl = document.getElementById('waitlistMsg');

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function showMessage(text, type) {
    msgEl.textContent = text;
    msgEl.classList.remove('is-success', 'is-error');
    if (type) msgEl.classList.add(type);
  }

  /* Confetti burst on successful signup */
  function createConfetti(container) {
    const colors = ['#FFB000', '#FFD060', '#FFA000', '#FFFFFF', '#FFE0A0'];
    for (let i = 0; i < 30; i++) {
      const confetti = document.createElement('span');
      confetti.style.cssText = `
        position: absolute;
        width: ${Math.random() * 6 + 3}px;
        height: ${Math.random() * 6 + 3}px;
        background: ${colors[Math.floor(Math.random() * colors.length)]};
        border-radius: ${Math.random() > 0.5 ? '50%' : '2px'};
        left: 50%;
        top: 50%;
        pointer-events: none;
        z-index: 10;
        opacity: 1;
        transform: translate(-50%, -50%);
        animation: confettiBurst ${Math.random() * 0.6 + 0.6}s ease-out forwards;
        --tx: ${(Math.random() - 0.5) * 300}px;
        --ty: ${Math.random() * -200 - 50}px;
        --r: ${Math.random() * 720 - 360}deg;
      `;
      container.appendChild(confetti);
      setTimeout(() => confetti.remove(), 1200);
    }
  }

  // Inject confetti keyframe animation
  const confettiStyle = document.createElement('style');
  confettiStyle.textContent = `
    @keyframes confettiBurst {
      0% { transform: translate(-50%, -50%) rotate(0deg) scale(1); opacity: 1; }
      100% { transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) rotate(var(--r)) scale(0); opacity: 0; }
    }
  `;
  document.head.appendChild(confettiStyle);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const value = emailInput.value.trim();

    if (!value) {
      showMessage('Enter your email to join the waitlist.', 'is-error');
      emailInput.focus();
      emailInput.style.animation = 'shake 0.5s ease-in-out';
      setTimeout(() => { emailInput.style.animation = ''; }, 500);
      return;
    }

    if (!EMAIL_RE.test(value)) {
      showMessage('That email doesn\u2019t look right. Double-check and try again.', 'is-error');
      emailInput.focus();
      emailInput.style.animation = 'shake 0.5s ease-in-out';
      setTimeout(() => { emailInput.style.animation = ''; }, 500);
      return;
    }

    // No backend yet — simulate success locally.
    showMessage('You\u2019re on the list. Welcome to SkillAmber.', 'is-success');
    createConfetti(form.parentElement);
    form.reset();

    // Pulse the button
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.style.animation = 'btnPulse 0.6s ease-out';
    setTimeout(() => { submitBtn.style.animation = ''; }, 600);
  });

  // Inject shake & button pulse keyframes
  const extraAnimations = document.createElement('style');
  extraAnimations.textContent = `
    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      10%, 50%, 90% { transform: translateX(-4px); }
      30%, 70% { transform: translateX(4px); }
    }
    @keyframes btnPulse {
      0% { box-shadow: 0 0 0 0 rgba(255, 176, 0, 0.5); }
      70% { box-shadow: 0 0 0 12px rgba(255, 176, 0, 0); }
      100% { box-shadow: 0 0 0 0 rgba(255, 176, 0, 0); }
    }
  `;
  document.head.appendChild(extraAnimations);
})();
