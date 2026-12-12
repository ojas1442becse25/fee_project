import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import './CareerGalaxy3D.css';

const RINGS_CONFIG = [
  {
    id: 'ring-1',
    radius: 2.35,
    tube: 0.017,
    rotX: Math.PI * 0.35,
    rotY: Math.PI * 0.08,
    rotZ: -Math.PI * 0.06,
    color: 0x38bdf8,
    opacity: 0.65,
    spinSpeed: 0.14,
  },
  {
    id: 'ring-2',
    radius: 3.4,
    tube: 0.015,
    rotX: -Math.PI * 0.28,
    rotY: -Math.PI * 0.22,
    rotZ: Math.PI * 0.14,
    color: 0x60a5fa,
    opacity: 0.56,
    spinSpeed: -0.11,
  },
  {
    id: 'ring-3',
    radius: 4.45,
    tube: 0.014,
    rotX: Math.PI * 0.17,
    rotY: Math.PI * 0.36,
    rotZ: -Math.PI * 0.20,
    color: 0x818cf8,
    opacity: 0.48,
    spinSpeed: 0.09,
  },
  {
    id: 'ring-4',
    radius: 5.45,
    tube: 0.012,
    rotX: -Math.PI * 0.38,
    rotY: Math.PI * 0.24,
    rotZ: Math.PI * 0.32,
    color: 0x34d399,
    opacity: 0.42,
    spinSpeed: -0.08,
  },
];

const CAREER_NODES = [
  {
    id: 'ai',
    label: 'AI & ML',
    color: 0x38bdf8,
    cssColor: '#38bdf8',
    ringIndex: 0,
    radius: 2.35,
    speed: 0.36,
    phase: 0.4,
  },
  {
    id: 'dev',
    label: 'CLOUD & DEV',
    color: 0x60a5fa,
    cssColor: '#60a5fa',
    ringIndex: 1,
    radius: 3.4,
    speed: 0.29,
    phase: 2.0,
  },
  {
    id: 'design',
    label: 'DESIGN',
    color: 0xa78bfa,
    cssColor: '#a78bfa',
    ringIndex: 1,
    radius: 3.4,
    speed: 0.26,
    phase: 5.15,
  },
  {
    id: 'cyber',
    label: 'CYBERSECURITY',
    color: 0x22d3ee,
    cssColor: '#22d3ee',
    ringIndex: 2,
    radius: 4.45,
    speed: 0.23,
    phase: 1.15,
  },
  {
    id: 'fintech',
    label: 'FINTECH',
    color: 0xf59e0b,
    cssColor: '#f59e0b',
    ringIndex: 2,
    radius: 4.45,
    speed: 0.21,
    phase: 4.1,
  },
  {
    id: 'data',
    label: 'DATA SCIENCE',
    color: 0x34d399,
    cssColor: '#34d399',
    ringIndex: 3,
    radius: 5.45,
    speed: 0.18,
    phase: 3.2,
  },
];

function createGlowTexture(innerRgba, midRgba) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, innerRgba);
  gradient.addColorStop(0.35, midRgba);
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export default function CareerGalaxy3D() {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const tiltTargetRef = useRef({ x: 0, y: 0 });
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => {
      reducedMotionRef.current = media.matches;
      if (media.matches) {
        tiltTargetRef.current = { x: 0, y: 0 };
      }
    };
    syncPreference();
    media.addEventListener('change', syncPreference);
    return () => media.removeEventListener('change', syncPreference);
  }, []);

  function handlePointerMove(event) {
    if (event.pointerType === 'touch' || reducedMotionRef.current) return;
    const stage = stageRef.current;
    if (!stage) return;
    const { left, top, width, height } = stage.getBoundingClientRect();
    if (!width || !height) return;
    const nx = ((event.clientX - left) / width) * 2 - 1;
    const ny = ((event.clientY - top) / height) * 2 - 1;
    const maxTiltRad = THREE.MathUtils.degToRad(4.2);
    tiltTargetRef.current = {
      x: THREE.MathUtils.clamp(-ny * maxTiltRad, -maxTiltRad, maxTiltRad),
      y: THREE.MathUtils.clamp(nx * maxTiltRad, -maxTiltRad, maxTiltRad),
    };
  }

  function handlePointerLeave() {
    tiltTargetRef.current = { x: 0, y: 0 };
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const overlay = overlayRef.current;
    if (!canvas || !stage || !overlay) return;

    let animationFrameId = null;
    const initialW = stage.clientWidth || 560;
    const initialH = stage.clientHeight || 560;

    // 1. Scene & Camera
    const scene = new THREE.Scene();
    const fov = 36;
    const camera = new THREE.PerspectiveCamera(fov, initialW / initialH, 0.1, 100);

    const updateCameraDistance = (w, h) => {
      const aspect = w / h;
      camera.aspect = aspect;
      const targetHalfDimension = 6.5;
      const halfFovRad = (fov * Math.PI) / 360;
      let requiredDistance = targetHalfDimension / Math.tan(halfFovRad);
      if (aspect < 1) {
        requiredDistance /= aspect;
      }
      camera.position.set(0, 0, requiredDistance);
      camera.updateProjectionMatrix();
    };
    updateCameraDistance(initialW, initialH);

    // 2. Renderer (with WebGL2/WebGL1 automatic fallback via Three.js)
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initialW, initialH, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    // 3. Hierarchy: cursorTiltGroup wraps galaxyRoot so pointer tilt never fights autonomous orbit
    const cursorTiltGroup = new THREE.Group();
    const galaxyRoot = new THREE.Group();
    cursorTiltGroup.add(galaxyRoot);
    scene.add(cursorTiltGroup);

    // 4. Lighting
    const ambientLight = new THREE.AmbientLight(0x1e3a8a, 2.0);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xe0f2fe, 1.5);
    keyLight.position.set(-5, 7, 10);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x818cf8, 0.95);
    rimLight.position.set(6, -4, -6);
    scene.add(rimLight);

    const corePointLight = new THREE.PointLight(0x38bdf8, 4.2, 26, 1.2);
    galaxyRoot.add(corePointLight);

    // 5. Central Luminous Sphere & Holographic Shells
    const orbGroup = new THREE.Group();

    const coreGeo = new THREE.SphereGeometry(0.92, 48, 48);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x0f3b7a,
      emissive: 0x0284c7,
      emissiveIntensity: 1.55,
      roughness: 0.18,
      metalness: 0.82,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    orbGroup.add(coreMesh);

    const innerWireGeo = new THREE.IcosahedronGeometry(1.18, 2);
    const innerWireMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
    });
    const innerWireMesh = new THREE.Mesh(innerWireGeo, innerWireMat);
    orbGroup.add(innerWireMesh);

    const outerCageGeo = new THREE.IcosahedronGeometry(1.42, 1);
    const outerCageMat = new THREE.MeshBasicMaterial({
      color: 0x818cf8,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
    });
    const outerCageMesh = new THREE.Mesh(outerCageGeo, outerCageMat);
    orbGroup.add(outerCageMesh);

    const equatorRingGeo = new THREE.TorusGeometry(1.52, 0.015, 14, 90);
    const equatorRingMat = new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
    });
    const equatorRing = new THREE.Mesh(equatorRingGeo, equatorRingMat);
    equatorRing.rotation.x = Math.PI * 0.42;
    orbGroup.add(equatorRing);

    const coreGlowTex = createGlowTexture('rgba(125, 211, 252, 0.9)', 'rgba(59, 130, 246, 0.35)');
    if (coreGlowTex) {
      const spriteMat = new THREE.SpriteMaterial({
        map: coreGlowTex,
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const coreSprite = new THREE.Sprite(spriteMat);
      coreSprite.scale.set(4.6, 4.6, 1);
      orbGroup.add(coreSprite);
    }

    galaxyRoot.add(orbGroup);

    // 6. Orbital Rings + Travelling Energy Beacons
    const ringGroups = [];
    const ringTilts = RINGS_CONFIG.map(({ rotX, rotY, rotZ }) => new THREE.Euler(rotX, rotY, rotZ));

    RINGS_CONFIG.forEach((config) => {
      const ringPivot = new THREE.Group();
      ringPivot.rotation.set(config.rotX, config.rotY, config.rotZ);

      const torusGeo = new THREE.TorusGeometry(config.radius, config.tube, 16, 140);
      const torusMat = new THREE.MeshBasicMaterial({
        color: config.color,
        transparent: true,
        opacity: config.opacity,
        blending: THREE.AdditiveBlending,
      });
      const torusMesh = new THREE.Mesh(torusGeo, torusMat);
      ringPivot.add(torusMesh);

      const beaconGeo = new THREE.SphereGeometry(0.068, 16, 16);
      const beaconMat = new THREE.MeshBasicMaterial({
        color: config.color,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
      });
      const beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
      ringPivot.add(beaconMesh);

      galaxyRoot.add(ringPivot);
      ringGroups.push({ group: ringPivot, beacon: beaconMesh, config });
    });

    // 7. Career Domain Nodes
    const nodeGlowTex = createGlowTexture('rgba(255, 255, 255, 0.95)', 'rgba(147, 197, 253, 0.25)');
    const nodeMeshes = CAREER_NODES.map((node) => {
      const nodeGroup = new THREE.Group();

      const sphereGeo = new THREE.SphereGeometry(0.24, 32, 32);
      const sphereMat = new THREE.MeshStandardMaterial({
        color: node.color,
        emissive: node.color,
        emissiveIntensity: 1.35,
        roughness: 0.16,
        metalness: 0.78,
      });
      nodeGroup.add(new THREE.Mesh(sphereGeo, sphereMat));

      const haloRingGeo = new THREE.TorusGeometry(0.36, 0.012, 10, 48);
      const haloRingMat = new THREE.MeshBasicMaterial({
        color: node.color,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
      });
      const haloRing = new THREE.Mesh(haloRingGeo, haloRingMat);
      haloRing.rotation.x = Math.PI * 0.36;
      nodeGroup.add(haloRing);

      if (nodeGlowTex) {
        const haloSprite = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: nodeGlowTex,
            color: node.color,
            transparent: true,
            opacity: 0.65,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        haloSprite.scale.set(1.05, 1.05, 1);
        nodeGroup.add(haloSprite);
      }

      galaxyRoot.add(nodeGroup);
      return { group: nodeGroup, haloRing, nodeData: node };
    });

    // 8. Constellation Lines from Core to Career Nodes
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
    });
    const lineGeo = new THREE.BufferGeometry();
    const linePositions = new Float32Array(CAREER_NODES.length * 6);
    lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    const lineSegments = new THREE.LineSegments(lineGeo, lineMat);
    galaxyRoot.add(lineSegments);

    // 9. Ambient Starfield Particles
    const particleCount = 150;
    const particleGeo = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    const particleColors = new Float32Array(particleCount * 3);
    const palette = [
      new THREE.Color(0xf8fafc),
      new THREE.Color(0x38bdf8),
      new THREE.Color(0x60a5fa),
      new THREE.Color(0x818cf8),
      new THREE.Color(0x34d399),
    ];

    for (let i = 0; i < particleCount; i++) {
      const r = 1.9 + Math.random() * 4.4;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI;
      particlePositions[i * 3] = r * Math.cos(phi) * Math.cos(theta);
      particlePositions[i * 3 + 1] = r * Math.sin(phi);
      particlePositions[i * 3 + 2] = r * Math.cos(phi) * Math.sin(theta);

      const c = palette[i % palette.length];
      particleColors[i * 3] = c.r;
      particleColors[i * 3 + 1] = c.g;
      particleColors[i * 3 + 2] = c.b;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(particleColors, 3));

    const particleTex = createGlowTexture('rgba(255, 255, 255, 1)', 'rgba(96, 165, 250, 0.35)');
    const particleMat = new THREE.PointsMaterial({
      size: 0.15,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      map: particleTex,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particlePoints = new THREE.Points(particleGeo, particleMat);
    galaxyRoot.add(particlePoints);

    // 10. Smooth Label Projection & Collision Avoidance State
    const labelElements = [...overlay.children];
    let labelMetrics = [];
    const measureLabels = () => {
      labelMetrics = labelElements.map((el) => ({
        halfW: Math.max(el.offsetWidth / 2, 34),
        halfH: Math.max(el.offsetHeight / 2, 14),
      }));
    };
    measureLabels();

    const smoothCoords = CAREER_NODES.map(() => ({ x: initialW / 2, y: initialH / 2, ready: false }));
    const tempVec = new THREE.Vector3();
    const localPos = new THREE.Vector3();

    let stageW = initialW;
    let stageH = initialH;
    let previousTime = null;
    let elapsedTime = 0;
    let visible = true;
    let contextLost = false;

    const projectLabels = () => {
      const margin = 10;
      const targets = nodeMeshes.map((item, idx) => {
        item.group.getWorldPosition(tempVec).project(camera);
        const { halfW, halfH } = labelMetrics[idx] || { halfW: 44, halfH: 15 };
        const rawX = (tempVec.x * 0.5 + 0.5) * stageW;
        const rawY = (-tempVec.y * 0.5 + 0.5) * stageH;
        const clampedX = THREE.MathUtils.clamp(rawX, halfW + margin, Math.max(halfW + margin, stageW - halfW - margin));
        const clampedY = THREE.MathUtils.clamp(rawY, halfH + margin, Math.max(halfH + margin, stageH - halfH - margin));
        return {
          idx,
          x: clampedX,
          y: clampedY,
          z: tempVec.z,
          halfW,
          halfH,
        };
      });

      // Gentle iterative separation so labels never overlap each other
      for (let pass = 0; pass < 4; pass++) {
        for (let i = 0; i < targets.length; i++) {
          for (let j = i + 1; j < targets.length; j++) {
            const a = targets[i];
            const b = targets[j];
            const overlapX = a.halfW + b.halfW + 10 - Math.abs(a.x - b.x);
            const overlapY = a.halfH + b.halfH + 8 - Math.abs(a.y - b.y);
            if (overlapX > 0 && overlapY > 0) {
              const dirY = a.y <= b.y ? -1 : 1;
              const shift = overlapY * 0.52;
              a.y = THREE.MathUtils.clamp(a.y + dirY * shift, a.halfH + margin, stageH - a.halfH - margin);
              b.y = THREE.MathUtils.clamp(b.y - dirY * shift, b.halfH + margin, stageH - b.halfH - margin);
            }
          }
        }
      }

      targets.forEach((t) => {
        const sc = smoothCoords[t.idx];
        if (!sc.ready) {
          sc.x = t.x;
          sc.y = t.y;
          sc.ready = true;
        } else {
          sc.x += (t.x - sc.x) * 0.24;
          sc.y += (t.y - sc.y) * 0.24;
        }
        const el = labelElements[t.idx];
        if (!el) return;
        const depthFade = THREE.MathUtils.clamp(1.06 - t.z * 0.5, 0.58, 1);
        el.style.transform = `translate3d(${sc.x.toFixed(1)}px, ${sc.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
        el.style.opacity = t.z < 1 ? depthFade.toFixed(2) : '0';
        el.style.zIndex = t.z < 0.7 ? '3' : '2';
        el.style.visibility = t.z < 1 ? 'visible' : 'hidden';
      });
    };

    const draw = (now) => {
      const rawDelta = previousTime !== null ? Math.min((now - previousTime) / 1000, 0.05) : 0.016;
      previousTime = now;
      const isReduced = reducedMotionRef.current;
      const speedScale = isReduced ? 0.18 : 1;
      const delta = rawDelta * speedScale;
      elapsedTime += delta;

      // Smooth cursor tilt (lerp, clamped 3-5 deg, smoothly returns to 0 on leave)
      const targetTiltX = isReduced ? 0 : tiltTargetRef.current.x;
      const targetTiltY = isReduced ? 0 : tiltTargetRef.current.y;
      cursorTiltGroup.rotation.x += (targetTiltX - cursorTiltGroup.rotation.x) * 0.08;
      cursorTiltGroup.rotation.y += (targetTiltY - cursorTiltGroup.rotation.y) * 0.08;

      // Autonomous scene rotation
      galaxyRoot.rotation.y = elapsedTime * 0.075;
      galaxyRoot.rotation.x = Math.sin(elapsedTime * 0.32) * 0.035;

      // Central core rotation & subtle pulse
      coreMesh.rotation.y += delta * 0.24;
      innerWireMesh.rotation.y -= delta * 0.22;
      innerWireMesh.rotation.x += delta * 0.14;
      outerCageMesh.rotation.y += delta * 0.11;
      outerCageMesh.rotation.z -= delta * 0.09;
      equatorRing.rotation.z += delta * 0.35;

      if (!isReduced) {
        const pulse = 1 + Math.sin(elapsedTime * 2.1) * 0.032;
        orbGroup.scale.setScalar(pulse);
        orbGroup.position.y = Math.sin(elapsedTime * 0.65) * 0.06;
        corePointLight.intensity = 4.0 + Math.sin(elapsedTime * 2.6) * 0.45;
      } else {
        orbGroup.scale.setScalar(1);
        orbGroup.position.y = 0;
      }

      // Rings & Beacons
      ringGroups.forEach(({ group, beacon, config }) => {
        group.rotation.z += config.spinSpeed * delta;
        const beaconAngle = elapsedTime * (config.spinSpeed > 0 ? 0.62 : -0.62);
        beacon.position.set(
          Math.cos(beaconAngle) * config.radius,
          Math.sin(beaconAngle) * config.radius,
          0
        );
      });

      // Starfield drift
      particlePoints.rotation.y += delta * 0.028;
      particlePoints.rotation.x -= delta * 0.012;

      // Orbiting career nodes + neural lines
      nodeMeshes.forEach(({ group, haloRing, nodeData }, idx) => {
        const angle = nodeData.phase + elapsedTime * nodeData.speed;
        localPos.set(
          Math.cos(angle) * nodeData.radius,
          Math.sin(angle) * nodeData.radius,
          0
        );
        localPos.applyEuler(ringTilts[nodeData.ringIndex]);
        group.position.copy(localPos);
        haloRing.rotation.z += delta * 0.6;

        linePositions[idx * 6] = 0;
        linePositions[idx * 6 + 1] = 0;
        linePositions[idx * 6 + 2] = 0;
        linePositions[idx * 6 + 3] = localPos.x;
        linePositions[idx * 6 + 4] = localPos.y;
        linePositions[idx * 6 + 5] = localPos.z;
      });
      lineGeo.attributes.position.needsUpdate = true;

      renderer.render(scene, camera);
      projectLabels();
      if (!stage.dataset.rendered) stage.dataset.rendered = 'true';
    };

    const startLoop = () => {
      cancelAnimationFrame(animationFrameId);
      if (contextLost || !visible || document.hidden) return;
      previousTime = null;
      const tick = (now) => {
        draw(now);
        animationFrameId = requestAnimationFrame(tick);
      };
      animationFrameId = requestAnimationFrame(tick);
    };

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) startLoop();
        else cancelAnimationFrame(animationFrameId);
      },
      { threshold: 0.02 }
    );
    intersectionObserver.observe(stage);

    const handleContextLoss = (e) => {
      e.preventDefault();
      contextLost = true;
      cancelAnimationFrame(animationFrameId);
    };
    const handleContextRestored = () => {
      contextLost = false;
      startLoop();
    };
    const handleVisibility = () => {
      if (document.hidden) cancelAnimationFrame(animationFrameId);
      else startLoop();
    };

    canvas.addEventListener('webglcontextlost', handleContextLoss);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);
    document.addEventListener('visibilitychange', handleVisibility);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          stageW = width;
          stageH = height;
          measureLabels();
          updateCameraDistance(width, height);
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
          renderer.setSize(width, height, false);
        }
      }
    });
    resizeObserver.observe(stage);

    // Ensure labels re-measure once webfonts finish loading
    if (document.fonts?.ready) {
      document.fonts.ready.then(measureLabels).catch(() => {});
    }

    startLoop();

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      canvas.removeEventListener('webglcontextlost', handleContextLoss);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      document.removeEventListener('visibilitychange', handleVisibility);
      delete stage.dataset.rendered;

      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      if (coreGlowTex) coreGlowTex.dispose();
      if (nodeGlowTex) nodeGlowTex.dispose();
      if (particleTex) particleTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      className="career-galaxy-stage"
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label="Interactive 3D Career Galaxy Visualization"
    >
      <div className="galaxy-ambient-aura" aria-hidden="true" />
      <canvas ref={canvasRef} className="galaxy-canvas" aria-hidden="true" />
      <div className="galaxy-nodes-overlay" ref={overlayRef} aria-hidden="true">
        {CAREER_NODES.map(({ id, label, cssColor }) => (
          <div key={id} className="galaxy-node-pill">
            <span
              className="node-pill-dot"
              style={{ backgroundColor: cssColor, boxShadow: `0 0 8px ${cssColor}` }}
            />
            <span className="node-pill-label">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
