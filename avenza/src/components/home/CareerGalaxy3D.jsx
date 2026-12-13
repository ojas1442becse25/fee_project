import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import './CareerGalaxy3D.css';

const RINGS_CONFIG = [
  {
    id: 'ring-1',
    radius: 2.35,
    tube: 0.022,
    rotX: Math.PI * 0.35,
    rotY: Math.PI * 0.08,
    rotZ: -Math.PI * 0.06,
    color: 0x38bdf8,
    opacity: 0.84,
    spinSpeed: 0.14,
  },
  {
    id: 'ring-2',
    radius: 3.4,
    tube: 0.020,
    rotX: -Math.PI * 0.28,
    rotY: -Math.PI * 0.22,
    rotZ: Math.PI * 0.14,
    color: 0x60a5fa,
    opacity: 0.76,
    spinSpeed: -0.11,
  },
  {
    id: 'ring-3',
    radius: 4.45,
    tube: 0.018,
    rotX: Math.PI * 0.17,
    rotY: Math.PI * 0.36,
    rotZ: -Math.PI * 0.20,
    color: 0x818cf8,
    opacity: 0.68,
    spinSpeed: 0.09,
  },
  {
    id: 'ring-4',
    radius: 5.45,
    tube: 0.016,
    rotX: -Math.PI * 0.38,
    rotY: Math.PI * 0.24,
    rotZ: Math.PI * 0.32,
    color: 0x34d399,
    opacity: 0.60,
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
  const startLoopRef = useRef(null);
  const renderOnceRef = useRef(null);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => {
      reducedMotionRef.current = media.matches;
      if (media.matches) {
        tiltTargetRef.current = { x: 0, y: 0 };
      }
      startLoopRef.current?.();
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
    let resizeRafId = null;
    let isDisposed = false;
    const initialW = stage.clientWidth || 560;
    const initialH = stage.clientHeight || 560;

    // 1. Scene & Camera
    const scene = new THREE.Scene();
    const fov = 36;
    const camera = new THREE.PerspectiveCamera(fov, initialW / initialH, 1, 60);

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

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(initialW, initialH, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.38;

    // 3. Hierarchy: cursorTiltGroup wraps galaxyRoot so pointer tilt never fights autonomous orbit
    const cursorTiltGroup = new THREE.Group();
    const galaxyRoot = new THREE.Group();
    cursorTiltGroup.add(galaxyRoot);
    scene.add(cursorTiltGroup);

    // 4. Lighting
    const ambientLight = new THREE.AmbientLight(0x2563eb, 2.8);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xe0f2fe, 2.1);
    keyLight.position.set(-5, 7, 10);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x818cf8, 1.45);
    rimLight.position.set(6, -4, -6);
    scene.add(rimLight);

    const corePointLight = new THREE.PointLight(0x38bdf8, 5.6, 28, 1.1);
    galaxyRoot.add(corePointLight);

    // 5. Central Luminous Sphere & Holographic Shells
    const orbGroup = new THREE.Group();

    const coreGeo = new THREE.SphereGeometry(0.96, 48, 48);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.55,
      roughness: 0.22,
      metalness: 0.32,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    orbGroup.add(coreMesh);

    const innerWireGeo = new THREE.IcosahedronGeometry(1.22, 2);
    const innerWireMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      wireframe: true,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
    });
    const innerWireMesh = new THREE.Mesh(innerWireGeo, innerWireMat);
    orbGroup.add(innerWireMesh);

    const outerCageGeo = new THREE.IcosahedronGeometry(1.46, 1);
    const outerCageMat = new THREE.MeshBasicMaterial({
      color: 0x818cf8,
      wireframe: true,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
    });
    const outerCageMesh = new THREE.Mesh(outerCageGeo, outerCageMat);
    orbGroup.add(outerCageMesh);

    const equatorRingGeo = new THREE.TorusGeometry(1.56, 0.018, 14, 90);
    const equatorRingMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
    });
    const equatorRing = new THREE.Mesh(equatorRingGeo, equatorRingMat);
    equatorRing.rotation.x = Math.PI * 0.42;
    orbGroup.add(equatorRing);

    const coreGlowTex = createGlowTexture('rgba(186, 230, 253, 0.95)', 'rgba(56, 189, 248, 0.42)');
    if (coreGlowTex) {
      const spriteMat = new THREE.SpriteMaterial({
        map: coreGlowTex,
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const coreSprite = new THREE.Sprite(spriteMat);
      coreSprite.scale.set(5.5, 5.5, 1);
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
    const nodeGlowTex = createGlowTexture('rgba(255, 255, 255, 0.95)', 'rgba(147, 197, 253, 0.35)');
    const nodeMeshes = CAREER_NODES.map((node) => {
      const nodeGroup = new THREE.Group();

      const sphereGeo = new THREE.SphereGeometry(0.27, 32, 32);
      const sphereMat = new THREE.MeshStandardMaterial({
        color: node.color,
        emissive: node.color,
        emissiveIntensity: 1.5,
        roughness: 0.2,
        metalness: 0.28,
      });
      nodeGroup.add(new THREE.Mesh(sphereGeo, sphereMat));

      const haloRingGeo = new THREE.TorusGeometry(0.41, 0.015, 10, 48);
      const haloRingMat = new THREE.MeshBasicMaterial({
        color: node.color,
        transparent: true,
        opacity: 0.78,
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
            opacity: 0.88,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        haloSprite.scale.set(1.22, 1.22, 1);
        nodeGroup.add(haloSprite);
      }

      galaxyRoot.add(nodeGroup);
      return { group: nodeGroup, haloRing, nodeData: node };
    });

    // 8. Constellation Lines from Core to Career Nodes
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.36,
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
      size: 0.17,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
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

    const smoothCoords = CAREER_NODES.map(() => ({
      x: initialW / 2,
      y: initialH / 2,
      ready: false,
      lastTransform: '',
      lastOpacity: '',
      lastZIndex: '',
      lastVisibility: '',
    }));
    const targets = CAREER_NODES.map((_, idx) => ({
      idx,
      x: initialW / 2,
      y: initialH / 2,
      worldZ: 0,
      ndcZ: 0,
      halfW: 44,
      halfH: 15,
    }));
    const tempVec = new THREE.Vector3();
    const localPos = new THREE.Vector3();

    let stageW = initialW;
    let stageH = initialH;
    let previousTime = null;
    let elapsedTime = 0;
    let visible = true;
    let contextLost = false;
    let hasMarkedRendered = false;

    const projectLabels = (delta) => {
      const margin = stageW < 380 ? 8 : 10;
      const centerX = stageW / 2;
      const centerY = stageH / 2;

      for (let idx = 0; idx < nodeMeshes.length; idx++) {
        nodeMeshes[idx].group.getWorldPosition(tempVec);
        const worldZ = tempVec.z;
        tempVec.project(camera);
        const { halfW, halfH } = labelMetrics[idx] || { halfW: 44, halfH: 15 };
        const nodeX = (tempVec.x * 0.5 + 0.5) * stageW;
        const nodeY = (-tempVec.y * 0.5 + 0.5) * stageH;

        // Push the label outward from the orbit centre so it sits beside its
        // node rather than directly on top of it.
        let dirX = nodeX - centerX;
        let dirY = nodeY - centerY;
        const distance = Math.hypot(dirX, dirY) || 1;
        dirX /= distance;
        dirY /= distance;

        const rawX = nodeX + dirX * (halfW + 16);
        const rawY = nodeY + dirY * (halfH + 16);
        const t = targets[idx];
        t.x = THREE.MathUtils.clamp(rawX, halfW + margin, Math.max(halfW + margin, stageW - halfW - margin));
        t.y = THREE.MathUtils.clamp(rawY, halfH + margin, Math.max(halfH + margin, stageH - halfH - margin));

        // Keep labels clear of the central glowing core sphere
        const dxCenter = t.x - centerX;
        const dyCenter = t.y - centerY;
        const distCenter = Math.hypot(dxCenter, dyCenter) || 1;
        const minCenterClearance = Math.min(stageW, stageH) * 0.23 + halfW * 0.45;
        if (distCenter < minCenterClearance) {
          const pushX = centerX + (dxCenter / distCenter) * minCenterClearance;
          const pushY = centerY + (dyCenter / distCenter) * minCenterClearance;
          t.x = THREE.MathUtils.clamp(pushX, halfW + margin, Math.max(halfW + margin, stageW - halfW - margin));
          t.y = THREE.MathUtils.clamp(pushY, halfH + margin, Math.max(halfH + margin, stageH - halfH - margin));
        }

        t.worldZ = worldZ;
        t.ndcZ = tempVec.z;
        t.halfW = halfW;
        t.halfH = halfH;
      }

      // Gentle iterative separation so labels never overlap each other
      for (let pass = 0; pass < 7; pass++) {
        for (let i = 0; i < targets.length; i++) {
          for (let j = i + 1; j < targets.length; j++) {
            const a = targets[i];
            const b = targets[j];
            const overlapX = a.halfW + b.halfW + 10 - Math.abs(a.x - b.x);
            const overlapY = a.halfH + b.halfH + 8 - Math.abs(a.y - b.y);
            if (overlapX > 0 && overlapY > 0) {
              // Resolve along whichever axis needs the smaller nudge so pills
              // keep their outward placement instead of stacking vertically.
              if (overlapY <= overlapX * 1.15) {
                const dirY = a.y <= b.y ? -1 : 1;
                const shift = overlapY * 0.55;
                a.y = THREE.MathUtils.clamp(a.y + dirY * shift, a.halfH + margin, stageH - a.halfH - margin);
                b.y = THREE.MathUtils.clamp(b.y - dirY * shift, b.halfH + margin, stageH - b.halfH - margin);
              } else {
                const dirX = a.x <= b.x ? -1 : 1;
                const shift = overlapX * 0.55;
                a.x = THREE.MathUtils.clamp(a.x + dirX * shift, a.halfW + margin, stageW - a.halfW - margin);
                b.x = THREE.MathUtils.clamp(b.x - dirX * shift, b.halfW + margin, stageW - b.halfW - margin);
              }
            }
          }
        }
      }

      const smoothFactor = delta > 0 ? 1 - Math.exp(-12 * delta) : 1;

      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        const sc = smoothCoords[t.idx];
        if (!sc.ready || delta === 0) {
          sc.x = t.x;
          sc.y = t.y;
          sc.ready = true;
        } else {
          sc.x += (t.x - sc.x) * smoothFactor;
          sc.y += (t.y - sc.y) * smoothFactor;
        }

        const el = labelElements[t.idx];
        if (!el) continue;

        const isFrontVisible = t.ndcZ < 1;
        const nextVisibility = isFrontVisible ? 'visible' : 'hidden';
        if (sc.lastVisibility !== nextVisibility) {
          el.style.visibility = nextVisibility;
          sc.lastVisibility = nextVisibility;
        }

        const depthFade = THREE.MathUtils.clamp(0.88 + (t.worldZ / 5.5) * 0.14, 0.74, 1);
        const nextOpacity = isFrontVisible ? depthFade.toFixed(2) : '0';
        if (sc.lastOpacity !== nextOpacity) {
          el.style.opacity = nextOpacity;
          sc.lastOpacity = nextOpacity;
        }

        const nextZIndex = t.worldZ >= 0 ? '3' : '2';
        if (sc.lastZIndex !== nextZIndex) {
          el.style.zIndex = nextZIndex;
          sc.lastZIndex = nextZIndex;
        }

        const nextTransform = `translate3d(${sc.x.toFixed(1)}px, ${sc.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
        if (sc.lastTransform !== nextTransform) {
          el.style.transform = nextTransform;
          sc.lastTransform = nextTransform;
        }
      }
    };

    const draw = (now) => {
      const rawDelta = previousTime !== null ? Math.min(Math.max((now - previousTime) / 1000, 0.001), 0.05) : 0.016;
      previousTime = now;
      const isReduced = reducedMotionRef.current;
      // Under OS reduced-motion (e.g. Windows Animation Effects Off), run calm slow glide
      // without aggressive pulse scaling or cursor wobble so the 3D orbit still stays alive.
      const delta = isReduced ? rawDelta * 0.35 : rawDelta;
      elapsedTime += delta;

      // Frame-rate-independent cursor tilt (clamped 4.2 deg, smoothly returns to 0 on leave)
      const targetTiltX = isReduced ? 0 : tiltTargetRef.current.x;
      const targetTiltY = isReduced ? 0 : tiltTargetRef.current.y;
      const tiltLerp = isReduced ? 1 : 1 - Math.exp(-5.5 * rawDelta);
      cursorTiltGroup.rotation.x += (targetTiltX - cursorTiltGroup.rotation.x) * tiltLerp;
      cursorTiltGroup.rotation.y += (targetTiltY - cursorTiltGroup.rotation.y) * tiltLerp;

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
        corePointLight.intensity = 5.2 + Math.sin(elapsedTime * 2.6) * 0.55;
      } else {
        orbGroup.scale.setScalar(1);
        orbGroup.position.y = 0;
        corePointLight.intensity = 5.2;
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
      projectLabels(delta);
      if (!hasMarkedRendered) {
        stage.dataset.rendered = 'true';
        hasMarkedRendered = true;
      }
    };

    const stopLoop = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
    };

    const renderStaticFrame = () => {
      stopLoop();
      if (isDisposed || contextLost) return;
      previousTime = null;
      draw(performance.now());
    };

    const startLoop = () => {
      if (isDisposed || contextLost || !visible || document.hidden) return;
      if (animationFrameId !== null) return;
      previousTime = null;
      const tick = (now) => {
        animationFrameId = null;
        if (isDisposed || contextLost || !visible || document.hidden) return;
        draw(now);
        animationFrameId = requestAnimationFrame(tick);
      };
      animationFrameId = requestAnimationFrame(tick);
    };

    startLoopRef.current = startLoop;
    renderOnceRef.current = renderStaticFrame;

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) startLoop();
        else stopLoop();
      },
      { threshold: 0, rootMargin: '120px' }
    );
    intersectionObserver.observe(stage);

    const handleContextLoss = (e) => {
      e.preventDefault();
      contextLost = true;
      stopLoop();
    };
    const handleContextRestored = () => {
      contextLost = false;
      startLoop();
    };
    const handleVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };

    canvas.addEventListener('webglcontextlost', handleContextLoss);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);
    document.addEventListener('visibilitychange', handleVisibility);

    const resizeObserver = new ResizeObserver((entries) => {
      const lastEntry = entries[entries.length - 1];
      if (!lastEntry) return;
      const { width, height } = lastEntry.contentRect;
      if (width <= 0 || height <= 0) return;

      cancelAnimationFrame(resizeRafId);
      resizeRafId = requestAnimationFrame(() => {
        if (isDisposed) return;
        stageW = width;
        stageH = height;
        measureLabels();
        updateCameraDistance(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
        renderer.setSize(width, height, false);
        if (animationFrameId === null) {
          startLoop();
        }
      });
    });
    resizeObserver.observe(stage);

    // Ensure labels re-measure once webfonts finish loading
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (isDisposed) return;
        measureLabels();
      }).catch(() => {});
    }

    startLoop();

    return () => {
      isDisposed = true;
      startLoopRef.current = null;
      renderOnceRef.current = null;
      cancelAnimationFrame(resizeRafId);
      stopLoop();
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
