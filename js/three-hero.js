/**
 * 《光隙之間｜IN THE APERTURE》Hero 互動光影場景
 * - 優先使用 Three.js r128 WebGL 渲染建築光窗隔板、斜射光束與微塵粒子
 * - 若離線或 WebGL 不可用，自動降級為 2D Canvas 光影動畫，確保零錯誤且永不空白
 */
(function () {
  "use strict";

  const MOODS = {
    morning: {
      beamColor: 0x8bbbc4,
      beamOpacity: 0.14,
      panelColor: 0xe6e4de,
      particleColor: 0x6ea0aa,
      canvasTop: "rgba(110, 165, 178, 0.28)",
      canvasBottom: "rgba(218, 198, 154, 0.04)",
      dot: "rgba(75, 128, 138, 0.45)",
      angleOffset: -0.18,
    },
    dusk: {
      beamColor: 0xc98a45,
      beamOpacity: 0.2,
      panelColor: 0xebe6dc,
      particleColor: 0xc98a45,
      canvasTop: "rgba(196, 128, 62, 0.34)",
      canvasBottom: "rgba(196, 128, 62, 0.02)",
      dot: "rgba(184, 122, 61, 0.5)",
      angleOffset: 0.12,
    },
    night: {
      beamColor: 0x6e8fa3,
      beamOpacity: 0.16,
      panelColor: 0x3b3d3e,
      particleColor: 0xd9a86c,
      canvasTop: "rgba(122, 152, 176, 0.26)",
      canvasBottom: "rgba(215, 156, 91, 0.05)",
      dot: "rgba(215, 156, 91, 0.58)",
      angleOffset: 0.26,
    },
  };

  window.initHeroLightScene = function initHeroLightScene(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) {
      return { setMood: function () {} };
    }

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let currentMood = "dusk";
    let isVisible = true;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    function handlePointerMove(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.tx = ((clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.ty = ((clientY - rect.top) / rect.height - 0.5) * 2;
    }

    window.addEventListener(
      "pointermove",
      function (e) {
        handlePointerMove(e.clientX, e.clientY);
      },
      { passive: true }
    );

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        function (entries) {
          isVisible = entries[0] ? entries[0].isIntersecting : true;
        },
        { threshold: 0.05 }
      );
      observer.observe(canvas.parentElement || canvas);
    }

    if (window.THREE) {
      try {
        return createThreeScene(canvas);
      } catch (err) {
        // Fallback to 2D canvas below
      }
    }
    return createCanvas2DFallback(canvas);

    function createThreeScene(el) {
      const THREE = window.THREE;
      const renderer = new THREE.WebGLRenderer({
        canvas: el,
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
      camera.position.set(0, 0.2, 8.2);

      const group = new THREE.Group();
      scene.add(group);

      const slabGeo = new THREE.BoxGeometry(0.18, 7.6, 2.2);
      const slabMat = new THREE.MeshBasicMaterial({
        color: MOODS[currentMood].panelColor,
        transparent: true,
        opacity: 0.24,
        wireframe: false,
      });
      const edgeMat = new THREE.LineBasicMaterial({
        color: 0x8f8779,
        transparent: true,
        opacity: 0.22,
      });

      const slabPositions = [-2.2, -0.4, 1.35, 3.0];
      const slabs = slabPositions.map(function (xPos, idx) {
        const mesh = new THREE.Mesh(slabGeo, slabMat);
        mesh.position.set(xPos + 0.8, idx % 2 === 0 ? 0.2 : -0.3, -1.2 - idx * 0.45);
        mesh.rotation.y = 0.42;
        const edges = new THREE.LineSegments(
          new THREE.EdgesGeometry(slabGeo),
          edgeMat
        );
        mesh.add(edges);
        group.add(mesh);
        return mesh;
      });

      const beamGroup = new THREE.Group();
      const beamMat = new THREE.MeshBasicMaterial({
        color: MOODS[currentMood].beamColor,
        transparent: true,
        opacity: MOODS[currentMood].beamOpacity,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });

      const beamConfigs = [
        { w: 2.2, h: 11, x: 0.6, y: 0.4, z: -0.6, rz: -0.48 },
        { w: 1.4, h: 10.5, x: 2.5, y: 0.2, z: -1.1, rz: -0.52 },
        { w: 3.1, h: 12, x: -1.2, y: 0.8, z: -2.1, rz: -0.44 },
      ];

      beamConfigs.forEach(function (cfg) {
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(cfg.w, cfg.h), beamMat);
        plane.position.set(cfg.x, cfg.y, cfg.z);
        plane.rotation.z = cfg.rz;
        beamGroup.add(plane);
      });
      group.add(beamGroup);

      const count = 210;
      const positions = new Float32Array(count * 3);
      const speeds = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.35) * 12;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 8;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 6;
        speeds[i] = 0.002 + Math.random() * 0.004;
      }

      const particleGeo = new THREE.BufferGeometry();
      particleGeo.setAttribute(
        "position",
        new THREE.BufferAttribute(positions, 3)
      );
      const particleMat = new THREE.PointsMaterial({
        color: MOODS[currentMood].particleColor,
        size: 0.055,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
      });
      const particles = new THREE.Points(particleGeo, particleMat);
      scene.add(particles);

      function resize() {
        const parent = el.parentElement;
        const w = parent ? parent.clientWidth : window.innerWidth;
        const h = parent ? parent.clientHeight : window.innerHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / Math.max(h, 1);
        camera.updateProjectionMatrix();
      }
      resize();
      window.addEventListener("resize", resize);

      let targetBeamColor = new THREE.Color(MOODS[currentMood].beamColor);
      let targetPanelColor = new THREE.Color(MOODS[currentMood].panelColor);
      let targetParticleColor = new THREE.Color(MOODS[currentMood].particleColor);

      function renderFrame(time) {
        if (isVisible) {
          pointer.x += (pointer.tx - pointer.x) * 0.04;
          pointer.y += (pointer.ty - pointer.y) * 0.04;

          const mood = MOODS[currentMood];
          beamMat.color.lerp(targetBeamColor, 0.04);
          slabMat.color.lerp(targetPanelColor, 0.04);
          particleMat.color.lerp(targetParticleColor, 0.04);
          beamMat.opacity += (mood.beamOpacity - beamMat.opacity) * 0.04;

          const t = time * 0.00035;
          group.rotation.y = pointer.x * 0.14 + Math.sin(t) * 0.04;
          group.rotation.x = pointer.y * 0.06;

          beamGroup.rotation.z =
            mood.angleOffset + pointer.x * 0.08 + Math.sin(t * 1.4) * 0.03;

          slabs.forEach(function (slab, i) {
            slab.rotation.y = 0.42 + Math.sin(t + i * 0.7) * 0.04;
          });

          const arr = particleGeo.attributes.position.array;
          for (let i = 0; i < count; i++) {
            arr[i * 3 + 1] += speeds[i];
            arr[i * 3] += Math.sin(t * 2 + i) * 0.0012;
            if (arr[i * 3 + 1] > 4.2) arr[i * 3 + 1] = -4.2;
          }
          particleGeo.attributes.position.needsUpdate = true;

          renderer.render(scene, camera);
        }
        if (!prefersReduced) {
          requestAnimationFrame(renderFrame);
        }
      }

      if (prefersReduced) {
        renderer.render(scene, camera);
      } else {
        requestAnimationFrame(renderFrame);
      }

      return {
        setMood: function (moodKey) {
          if (!MOODS[moodKey]) return;
          currentMood = moodKey;
          targetBeamColor = new THREE.Color(MOODS[moodKey].beamColor);
          targetPanelColor = new THREE.Color(MOODS[moodKey].panelColor);
          targetParticleColor = new THREE.Color(MOODS[moodKey].particleColor);
          if (prefersReduced) {
            beamMat.color.copy(targetBeamColor);
            slabMat.color.copy(targetPanelColor);
            particleMat.color.copy(targetParticleColor);
            beamMat.opacity = MOODS[moodKey].beamOpacity;
            renderer.render(scene, camera);
          }
        },
      };
    }

    function createCanvas2DFallback(el) {
      const ctx = el.getContext("2d");
      if (!ctx) return { setMood: function () {} };

      const motes = Array.from({ length: 72 }, function () {
        return {
          x: Math.random(),
          y: Math.random(),
          r: 0.8 + Math.random() * 2.1,
          v: 0.00018 + Math.random() * 0.00038,
          phase: Math.random() * Math.PI * 2,
        };
      });

      function resize() {
        const parent = el.parentElement;
        const w = parent ? parent.clientWidth : window.innerWidth;
        const h = parent ? parent.clientHeight : window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        el.width = w * dpr;
        el.height = h * dpr;
        el.style.width = w + "px";
        el.style.height = h + "px";
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      resize();
      window.addEventListener("resize", resize);

      function draw(time) {
        if (isVisible) {
          const w = el.clientWidth;
          const h = el.clientHeight;
          const mood = MOODS[currentMood];
          pointer.x += (pointer.tx - pointer.x) * 0.05;
          pointer.y += (pointer.ty - pointer.y) * 0.05;

          ctx.clearRect(0, 0, w, h);

          const shiftX = pointer.x * 48;
          const beams = [
            { x0: w * 0.56, width: w * 0.14 },
            { x0: w * 0.72, width: w * 0.08 },
            { x0: w * 0.42, width: w * 0.18 },
          ];
          beams.forEach(function (b, idx) {
            const sway = Math.sin(time * 0.0004 + idx) * 18;
            const skew = w * (0.24 + mood.angleOffset * 0.28) + shiftX * (0.6 + idx * 0.2);
            const grad = ctx.createLinearGradient(b.x0, 0, b.x0 - skew, h);
            grad.addColorStop(0, mood.canvasTop);
            grad.addColorStop(1, mood.canvasBottom);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(b.x0 + sway, -20);
            ctx.lineTo(b.x0 + b.width + sway, -20);
            ctx.lineTo(b.x0 + b.width - skew + sway, h + 20);
            ctx.lineTo(b.x0 - skew + sway, h + 20);
            ctx.closePath();
            ctx.fill();
          });

          ctx.fillStyle = mood.dot;
          motes.forEach(function (m) {
            m.y -= m.v;
            if (m.y < -0.02) m.y = 1.02;
            const mx = m.x * w + Math.sin(time * 0.0008 + m.phase) * 14 + pointer.x * 16;
            const my = m.y * h + pointer.y * 10;
            ctx.beginPath();
            ctx.arc(mx, my, m.r, 0, Math.PI * 2);
            ctx.fill();
          });
        }
        if (!prefersReduced) {
          requestAnimationFrame(draw);
        }
      }

      if (prefersReduced) {
        draw(0);
      } else {
        requestAnimationFrame(draw);
      }

      return {
        setMood: function (moodKey) {
          if (MOODS[moodKey]) currentMood = moodKey;
          if (prefersReduced) draw(0);
        },
      };
    }
  };
})();
