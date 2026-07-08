import { useRef, useMemo, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars, Text, Sphere, MeshDistortMaterial } from '@react-three/drei';
import * as THREE from 'three';
import type { Planet } from '../types/universe.types';
import { EMOTION_COLORS } from '../types/universe.types';

const EMOTION_LABELS: Record<string, string> = {
    joy: 'Bucurie',
    sadness: 'Tristețe',
    anger: 'Furie',
    fear: 'Frică',
    surprise: 'Surpriză',
    trust: 'Încredere',
    neutral: 'Neutru'
};

function calculatePlanetColors(emotions: Record<string, number>) {
    const sorted = Object.entries(emotions)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3);

    return {
        primary: EMOTION_COLORS[sorted[0]?.[0]] || '#FFFFFF',
        secondary: EMOTION_COLORS[sorted[1]?.[0]] || '#CCCCCC',
        tertiary: EMOTION_COLORS[sorted[2]?.[0]] || '#999999'
    };
}

function generateSpiralPosition(index: number, total: number): [number, number, number] {
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const angle = index * goldenAngle;
    const radius = 6 + Math.sqrt(index / total) * 18;
    const height = (index / total - 0.5) * 12;

    return [
        Math.cos(angle) * radius,
        height,
        Math.sin(angle) * radius
    ];
}

type EmotionPlanetProps = {
    planet: Planet;
    onClick: (planet: Planet) => void;
};

function EmotionPlanet({ planet, onClick }: EmotionPlanetProps) {
    const meshRef = useRef<THREE.Mesh>(null);
    const glowRef = useRef<THREE.Mesh>(null);
    const atmosphereRef = useRef<THREE.Mesh>(null);
    const ringsRef = useRef<THREE.Mesh>(null);
    const [hovered, setHovered] = useState(false);

    const size = useMemo(() => {
        const maxEmotion = Math.max(...Object.values(planet.emotions));
        return 0.9 + maxEmotion * 1.8;
    }, [planet.emotions]);

    const rotationSpeed = useMemo(() => {
        return planet.type === 'journal' ? 0.001 : 0.0015;
    }, [planet.type]);

    const planetShader = useMemo(() => ({
        uniforms: {
            color1: { value: new THREE.Color(planet.colors.primary) },
            color2: { value: new THREE.Color(planet.colors.secondary) },
            color3: { value: new THREE.Color(planet.colors.tertiary) },
            time: { value: 0 },
            lightPos: { value: new THREE.Vector3(10, 10, 10) }
        },
        vertexShader: `
            varying vec3 vPosition;
            varying vec3 vNormal;
            varying vec2 vUv;
            
            void main() {
                vPosition = position;
                vNormal = normalize(normalMatrix * normal);
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform vec3 color1;
            uniform vec3 color2;
            uniform vec3 color3;
            uniform float time;
            uniform vec3 lightPos;
            
            varying vec3 vPosition;
            varying vec3 vNormal;
            varying vec2 vUv;
            
            float noise(vec3 p) {
                return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453);
            }
            
            float fbm(vec3 p) {
                float value = 0.0;
                float amplitude = 0.5;
                for(int i = 0; i < 4; i++) {
                    value += amplitude * noise(p);
                    p *= 2.0;
                    amplitude *= 0.5;
                }
                return value;
            }
            
            void main() {
                vec3 pos = vPosition * 3.0 + time * 0.1;
                float pattern = fbm(pos);
                
                float mixValue1 = (vPosition.y + 1.0) * 0.5;
                float mixValue2 = pattern * 0.3 + 0.7;
                
                vec3 baseColor = mix(color1, color2, mixValue1);
                baseColor = mix(baseColor, color3, mixValue2 * 0.4);
                
                vec3 lightDir = normalize(lightPos - vPosition);
                float diffuse = max(dot(vNormal, lightDir), 0.0);
                
                vec3 viewDir = normalize(cameraPosition - vPosition);
                float rim = 1.0 - max(dot(viewDir, vNormal), 0.0);
                rim = pow(rim, 3.0);
                
                vec3 reflectDir = reflect(-lightDir, vNormal);
                float spec = pow(max(dot(viewDir, reflectDir), 0.0), 32.0);
                
                vec3 finalColor = baseColor * (0.3 + diffuse * 0.7);
                finalColor += rim * color1 * 0.4;
                finalColor += spec * vec3(1.0) * 0.3;
                
                gl_FragColor = vec4(finalColor, 1.0);
            }
        `
    }), [planet.colors]);

    useFrame((state) => {
        if (meshRef.current) {
            meshRef.current.rotation.y += rotationSpeed;
            meshRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.2) * 0.1;

            const scale = hovered ? 1.08 : 1 + Math.sin(state.clock.elapsedTime) * 0.02;
            meshRef.current.scale.setScalar(scale);

            if (meshRef.current.material instanceof THREE.ShaderMaterial) {
                meshRef.current.material.uniforms.time.value = state.clock.elapsedTime;
            }
        }

        if (glowRef.current) {
            const glowScale = 1 + Math.sin(state.clock.elapsedTime * 0.8) * 0.05;
            glowRef.current.scale.setScalar(glowScale);
            glowRef.current.rotation.y -= rotationSpeed * 0.5;
        }

        if (atmosphereRef.current) {
            atmosphereRef.current.rotation.y += rotationSpeed * 1.5;
        }

        if (ringsRef.current) {
            ringsRef.current.rotation.z += rotationSpeed * 0.3;
        }
    });

    return (
        <group position={planet.position}>
            <mesh ref={glowRef}>
                <sphereGeometry args={[size * 1.3, 32, 32]} />
                <meshBasicMaterial
                    color={planet.colors.primary}
                    transparent
                    opacity={0.12}
                    side={THREE.BackSide}
                />
            </mesh>

            <mesh
                ref={meshRef}
                onClick={() => onClick(planet)}
                onPointerOver={() => setHovered(true)}
                onPointerOut={() => setHovered(false)}
            >
                <sphereGeometry args={[size, 64, 64]} />
                <shaderMaterial
                    attach="material"
                    args={[planetShader]}
                />
            </mesh>

            <mesh ref={atmosphereRef}>
                <sphereGeometry args={[size * 1.08, 32, 32]} />
                <meshPhongMaterial
                    color={planet.colors.secondary}
                    transparent
                    opacity={0.15}
                    shininess={100}
                    side={THREE.BackSide}
                />
            </mesh>

            {planet.type === 'journal' && (
                <Sphere args={[size * 1.05, 32, 32]}>
                    <MeshDistortMaterial
                        color={planet.colors.tertiary}
                        transparent
                        opacity={0.2}
                        distort={0.15}
                        speed={1.5}
                    />
                </Sphere>
            )}

            {planet.type === 'quiz' && (
                <>
                    <mesh ref={ringsRef} rotation={[Math.PI / 2.2, 0, 0]}>
                        <torusGeometry args={[size * 1.5, size * 0.12, 32, 100]} />
                        <meshStandardMaterial
                            color={planet.colors.tertiary}
                            transparent
                            opacity={0.7}
                            emissive={planet.colors.tertiary}
                            emissiveIntensity={0.3}
                            roughness={0.4}
                            metalness={0.6}
                        />
                    </mesh>

                    <mesh rotation={[Math.PI / 2.2, 0, Math.PI / 6]}>
                        <torusGeometry args={[size * 1.7, size * 0.08, 32, 100]} />
                        <meshStandardMaterial
                            color={planet.colors.secondary}
                            transparent
                            opacity={0.4}
                            emissive={planet.colors.secondary}
                            emissiveIntensity={0.2}
                            roughness={0.5}
                            metalness={0.4}
                        />
                    </mesh>
                </>
            )}

            <PlanetParticles
                position={[0, 0, 0]}
                color={planet.colors.primary}
                count={20}
                radius={size * 1.4}
            />

            {hovered && (
                <>
                    <Text
                        position={[0, size + 1.6, 0]}
                        fontSize={0.6}
                        color="white"
                        anchorX="center"
                        anchorY="middle"
                        outlineWidth={0.06}
                        outlineColor="#000000"
                    >
                        {planet.type === 'journal' ? 'Jurnal' : 'Quiz'}
                    </Text>
                    <Text
                        position={[0, size + 1, 0]}
                        fontSize={0.5}
                        color={planet.colors.primary}
                        anchorX="center"
                        anchorY="middle"
                        outlineWidth={0.04}
                        outlineColor="#000000"
                    >
                        {new Date(planet.date).toLocaleDateString('ro-RO', {
                            day: 'numeric',
                            month: 'short'
                        })}
                    </Text>
                </>
            )}
        </group>
    );
}

function Constellations({ planets }: { planets: Planet[] }) {
    const linesRef = useRef<THREE.Group>(null);

    const lines = useMemo(() => {
        const result: React.ReactElement[] = [];
        const sorted = [...planets].sort((a, b) =>
            new Date(a.date).getTime() - new Date(b.date).getTime()
        );

        for (let i = 0; i < sorted.length - 1; i++) {
            const start = new THREE.Vector3(...sorted[i].position);
            const end = new THREE.Vector3(...sorted[i + 1].position);

            const mid = new THREE.Vector3().lerpVectors(start, end, 0.5);
            mid.y += 1;

            const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
            const points = curve.getPoints(20);
            const geometry = new THREE.BufferGeometry().setFromPoints(points);

            result.push(
                <primitive
                    key={`constellation-${i}`}
                    object={new THREE.Line(
                        geometry,
                        new THREE.LineBasicMaterial({
                            color: sorted[i].colors.primary,
                            transparent: true,
                            opacity: 0.25,
                            linewidth: 1
                        })
                    )}
                />
            );
        }

        return result;
    }, [planets]);

    useFrame((state) => {
        if (linesRef.current) {
            linesRef.current.children.forEach((line, i) => {
                const material = (line as THREE.Line).material as THREE.LineBasicMaterial;
                material.opacity = 0.15 + Math.sin(state.clock.elapsedTime + i) * 0.1;
            });
        }
    });

    return <group ref={linesRef}>{lines}</group>;
}
function PlanetParticles({
                             position,
                             color,
                             count = 20,
                             radius = 3
                         }: {
    position: [number, number, number];
    color: string;
    count?: number;
    radius?: number;
}) {
    const particlesRef = useRef<THREE.Points>(null);

    const { geometry, material } = useMemo(() => {
        const positions = new Float32Array(count * 3);
        const sizes = new Float32Array(count);

        for (let i = 0; i < count; i++) {
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            const r = radius + (Math.random() - 0.5) * 0.5;

            positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
            positions[i * 3 + 2] = r * Math.cos(phi);

            sizes[i] = Math.random() * 0.015 + 0.005;
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 32;
        const ctx = canvas.getContext('2d')!;

        const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.5)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 32, 32);

        const tex = new THREE.CanvasTexture(canvas);

        const mat = new THREE.PointsMaterial({
            color: new THREE.Color(color),
            transparent: true,
            opacity: 0.4,
            sizeAttenuation: true,
            blending: THREE.AdditiveBlending,
            map: tex,
            depthWrite: false
        });

        return { geometry: geo, material: mat };
    }, [count, color, radius]);

    useFrame((state) => {
        if (particlesRef.current) {
            particlesRef.current.rotation.y += 0.0008;
            particlesRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.3) * 0.1;
        }
    });

    return (
        <primitive
            ref={particlesRef}
            object={new THREE.Points(geometry, material)}
            position={position}
        />
    );
}


function CosmicDust() {
    const particlesRef = useRef<THREE.Points>(null);

    const { geometry, material } = useMemo(() => {
        const count = 3000;
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const sizes = new Float32Array(count);

        for (let i = 0; i < count; i++) {
            const radius = 25 + Math.random() * 30;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);

            positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
            positions[i * 3 + 2] = radius * Math.cos(phi);

            const hue = 0.55 + Math.random() * 0.15;
            const saturation = 0.2 + Math.random() * 0.3;
            const lightness = 0.7 + Math.random() * 0.3;
            const color = new THREE.Color().setHSL(hue, saturation, lightness);

            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;

            sizes[i] = Math.random() * 0.015 + 0.005;
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 32;
        const ctx = canvas.getContext('2d')!;

        const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.5)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 32, 32);

        const tex = new THREE.CanvasTexture(canvas);

        const mat = new THREE.PointsMaterial({
            vertexColors: true,
            transparent: true,
            opacity: 0.6,
            sizeAttenuation: true,
            blending: THREE.AdditiveBlending,
            map: tex,
            depthWrite: false
        });

        return { geometry: geo, material: mat, texture: tex };
    }, []);

    useFrame(() => {
        if (particlesRef.current) {
            particlesRef.current.rotation.y += 0.00015;
            particlesRef.current.rotation.x += 0.00008;
        }
    });

    return <primitive ref={particlesRef} object={new THREE.Points(geometry, material)} />;
}

function BackgroundNebula() {
    const nebulaRef = useRef<THREE.Mesh>(null);

    useFrame(() => {
        if (nebulaRef.current) {
            nebulaRef.current.rotation.y += 0.0001;
            nebulaRef.current.rotation.z += 0.00005;
        }
    });

    return (
        <mesh ref={nebulaRef} position={[0, 0, -40]}>
            <sphereGeometry args={[50, 32, 32]} />
            <meshBasicMaterial
                color="#1a1a3e"
                transparent
                opacity={0.15}
                side={THREE.BackSide}
            />
        </mesh>
    );
}


type JournalData = {
    id: number;
    content: string;
    created_at: string;
    ai_joy: number;
    ai_sadness: number;
    ai_anger: number;
    ai_fear: number;
    ai_surprise: number;
    ai_trust: number;
    ai_neutral: number;
};

type QuizData = {
    id: number;
    created_at: string;
    ai_joy: number;
    ai_sadness: number;
    ai_anger: number;
    ai_fear: number;
    ai_surprise: number;
    ai_trust: number;
    ai_neutral: number;
};

type EmotionUniverseProps = {
    journals: JournalData[];
    quizzes: QuizData[];
};

export default function EmotionUniverse({ journals, quizzes }: EmotionUniverseProps) {
    const [selectedPlanet, setSelectedPlanet] = useState<Planet | null>(null);

    const planets = useMemo(() => {
        const result: Planet[] = [];
        let index = 0;

        journals.forEach((journal) => {
            const emotions = {
                joy: journal.ai_joy || 0,
                sadness: journal.ai_sadness || 0,
                anger: journal.ai_anger || 0,
                fear: journal.ai_fear || 0,
                surprise: journal.ai_surprise || 0,
                trust: journal.ai_trust || 0,
                neutral: journal.ai_neutral || 0
            };

            const colors = calculatePlanetColors(emotions);
            const position = generateSpiralPosition(index, journals.length + quizzes.length);

            result.push({
                id: journal.id,
                type: 'journal',
                date: journal.created_at,
                content: journal.content,
                emotions,
                dominantEmotions: Object.entries(emotions)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 3)
                    .map(([key]) => key),
                colors,
                position,
                size: 1
            });

            index++;
        });

        quizzes.forEach((quiz) => {
            const emotions = {
                joy: quiz.ai_joy || 0,
                sadness: quiz.ai_sadness || 0,
                anger: quiz.ai_anger || 0,
                fear: quiz.ai_fear || 0,
                surprise: quiz.ai_surprise || 0,
                trust: quiz.ai_trust || 0,
                neutral: quiz.ai_neutral || 0
            };

            const colors = calculatePlanetColors(emotions);
            const position = generateSpiralPosition(index, journals.length + quizzes.length);

            result.push({
                id: quiz.id,
                type: 'quiz',
                date: quiz.created_at,
                emotions,
                dominantEmotions: Object.entries(emotions)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 3)
                    .map(([key]) => key),
                colors,
                position,
                size: 1
            });

            index++;
        });

        return result;
    }, [journals, quizzes]);

    return (
        <div style={{ width: '100%', height: '100%', position: 'absolute' }}>
            <Canvas
                camera={{ position: [0, 8, 20], fov: 65 }}
                style={{
                    background: 'radial-gradient(ellipse at center, #0f1729 0%, #050810 100%)',
                    width: '100%',
                    height: '100%',
                    display: 'block'
                }}
                gl={{
                    antialias: true,
                    alpha: false,
                    powerPreference: 'high-performance'
                }}
            >
                <color attach="background" args={['#05091c']} />
                <fog attach="fog" args={['#05091c', 30, 60]} />

                <ambientLight intensity={0.15} />
                <pointLight position={[15, 15, 15]} intensity={0.8} color="#ffffff" />
                <pointLight position={[-15, -10, -15]} intensity={0.4} color="#6a5acd" />
                <spotLight
                    position={[0, 20, 0]}
                    angle={0.3}
                    penumbra={1}
                    intensity={0.5}
                    color="#8d73ff"
                />

                <Stars
                    radius={80}
                    depth={80}
                    count={3000}
                    factor={3}
                    saturation={0.3}
                    fade
                    speed={0.5}
                />
                <BackgroundNebula />
                <CosmicDust />

                {planets.map((planet) => (
                    <EmotionPlanet
                        key={`${planet.type}-${planet.id}`}
                        planet={planet}
                        onClick={setSelectedPlanet}
                    />
                ))}

                <Constellations planets={planets} />

                <OrbitControls
                    enableZoom={true}
                    enablePan={true}
                    enableRotate={true}
                    autoRotate
                    autoRotateSpeed={0.2}
                    minDistance={8}
                    maxDistance={60}
                    maxPolarAngle={Math.PI / 1.5}
                    minPolarAngle={Math.PI / 3}
                />
            </Canvas>

            {selectedPlanet && (
                <div style={{
                    position: 'absolute',
                    top: '20px',
                    right: '20px',
                    background: 'rgba(10, 15, 30, 0.92)',
                    padding: '24px',
                    borderRadius: '16px',
                    color: 'white',
                    maxWidth: '320px',
                    maxHeight: 'calc(100vh - 40px)',
                    overflowY: 'auto',
                    backdropFilter: 'blur(12px)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)'
                }}>
                    <button
                        onClick={() => setSelectedPlanet(null)}
                        style={{
                            position: 'absolute',
                            top: '12px',
                            right: '12px',
                            background: 'rgba(255, 255, 255, 0.1)',
                            border: 'none',
                            color: 'white',
                            fontSize: '20px',
                            cursor: 'pointer',
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'}
                    >
                        ×
                    </button>

                    <h3 style={{ marginTop: 0, marginBottom: '8px', fontSize: '20px' }}>
                        {selectedPlanet.type === 'journal' ? 'Jurnal' : 'Nova Quiz'}
                    </h3>
                    <p style={{ fontSize: '13px', opacity: 0.7, marginBottom: '20px' }}>
                        {new Date(selectedPlanet.date).toLocaleDateString('ro-RO', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric'
                        })}
                    </p>

                    <div style={{ marginTop: '18px' }}>
                        <h4 style={{ fontSize: '14px', marginBottom: '12px', opacity: 0.9 }}>
                            Emoții dominante:
                        </h4>
                        {Object.entries(selectedPlanet.emotions)
                            .sort(([, a], [, b]) => b - a)
                            .slice(0, 3)
                            .map(([emotion, value]) => (
                                <div key={emotion} style={{ marginBottom: '12px' }}>
                                    <div style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        marginBottom: '6px',
                                        fontSize: '13px'
                                    }}>
                                        <span style={{ fontWeight: 500 }}>
                                            {EMOTION_LABELS[emotion] || emotion}
                                        </span>
                                        <span style={{ opacity: 0.8 }}>
                                            {(value * 100).toFixed(0)}%
                                        </span>
                                    </div>
                                    <div style={{
                                        width: '100%',
                                        height: '6px',
                                        background: 'rgba(255, 255, 255, 0.08)',
                                        borderRadius: '3px',
                                        overflow: 'hidden'
                                    }}>
                                        <div style={{
                                            width: `${value * 100}%`,
                                            height: '100%',
                                            background: `linear-gradient(90deg, ${EMOTION_COLORS[emotion]}, ${EMOTION_COLORS[emotion]}dd)`,
                                            transition: 'width 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
                                            boxShadow: `0 0 8px ${EMOTION_COLORS[emotion]}66`
                                        }} />
                                    </div>
                                </div>
                            ))}
                    </div>
                </div>
            )}
        </div>
    );
}
