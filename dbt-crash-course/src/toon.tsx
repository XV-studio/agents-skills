import * as THREE from 'three';
import React, {useMemo} from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {cardGeo, FONT, makeLabel, PAL, Stage, Text3, useAt, usePop, useSeg} from './kit';
import {COL, M, Obj} from './objs';

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const cl = (x: number) => Math.max(0, Math.min(1, x));
const ez = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerpA = (a: number[], b: number[], k: number) => a.map((v, i) => lerp(v, b[i], k));

export const WHO: Record<string, {c: string; hair: string; style: string; scale?: number; glasses?: boolean}> = {
	maya: {c: '#1f9d8f', hair: '#5a3825', style: 'long'},
	mom: {c: '#e08a2e', hair: '#8a5a3c', style: 'bun'},
	dad: {c: '#6474d6', hair: '#3b3b3b', style: 'short'},
	partner: {c: '#2f8bd0', hair: '#2b2b2b', style: 'short'},
	friend: {c: '#d4699a', hair: '#c9962c', style: 'long'},
	therapist: {c: '#9a5fc9', hair: '#7a7a7a', style: 'short', glasses: true},
	child: {c: '#1f9d8f', hair: '#5a3825', style: 'long', scale: 0.62},
	other: {c: '#8a8fa3', hair: '#4a4a4a', style: 'short'},
	waiter: {c: '#3b3f55', hair: '#2b2b2b', style: 'short'},
};
//            lrz  lrx   rrz   rrx  lean crouch
const POSE: Record<string, number[]> = {
	down: [0.22, 0, 0.22, 0, 0, 0], up: [2.7, 0, 2.7, 0, 0, 0], cover: [-0.25, -2.5, -0.25, -2.5, 0.15, 0], hug: [-0.7, -1.2, -0.7, -1.2, 0.1, 0],
	reach: [0.3, -1.5, 0.3, -1.5, 0.05, 0], wave: [0.22, 0, 2.6, 0, 0, 0], phone: [0.22, 0, 0.35, -2.6, 0, 0], heart: [0.22, 0, -0.75, -1.05, 0, 0],
	open: [0.6, -0.8, 0.6, -0.8, 0, 0], point: [0.22, 0, 0.1, -1.5, 0, 0], sit: [0.3, -0.5, 0.3, -0.5, 0, 1], slump: [0.1, 0.1, 0.1, 0.1, 0.35, 0.3],
	type: [0, -1.2, 0, -1.2, 0.15, 0], hips: [0.9, 0.3, 0.9, 0.3, 0, 0], shrug: [1.1, -0.3, 1.1, -0.3, 0, 0], cross: [-0.9, -0.9, -0.9, -0.9, 0, 0],
};
//           brow mouth open eye tilt grey tremble
const MOOD: Record<string, number[]> = {
	calm: [0, 0.45, 0, 1, 0, 0, 0], happy: [-0.1, 1, 0.2, 1, -0.05, 0, 0], love: [-0.1, 1, 0.1, 1, -0.05, 0, 0], proud: [-0.15, 0.9, 0, 1, -0.12, 0, 0],
	sad: [0.4, -0.8, 0, 0.8, 0.32, 0.15, 0], angry: [-0.5, -0.6, 0, 1, 0.05, 0, 0.3], scared: [0.35, -0.2, 0.7, 1.3, 0, 0, 0.6], storm: [0.4, -0.5, 0.5, 1.25, 0.05, 0, 1],
	ashamed: [0.3, -0.5, 0, 0.6, 0.5, 0.1, 0], empty: [0, 0, 0, 0.7, 0.15, 0.75, 0], tired: [0.15, -0.1, 0, 0.45, 0.2, 0.25, 0], think: [-0.2, 0.1, 0, 1, -0.1, 0, 0],
};

export type ActorState = {who: string; x: number; y?: number; z?: number; s?: number; face?: number; pose: number[]; mood: number[]; moodName?: string; aura?: string; say?: string; sayT?: number; think?: boolean; hold?: string; walk?: number; op?: number};

const Bubble: React.FC<{text: string; pop: number; think?: boolean}> = ({text, pop, think}) => {
	const w = Math.min(4.6, Math.max(1.5, text.length * 0.125 + 0.6)), h = text.length > 34 ? 0.95 : 0.62;
	const tex = useMemo(() => makeLabel({title: text, w, h, color: '#1b2040', weight: 600, maxFs: 46}), [text]);
	const geo = useMemo(() => cardGeo(w, h, 0.08), [w, h]);
	return (
		<group position={[0, 2.95 + (1 - pop) * -0.3, 0.4]} scale={pop}>
			<mesh geometry={geo}><meshStandardMaterial color={think ? '#dfe5ff' : '#ffffff'} roughness={0.7} /></mesh>
			<mesh position={[0, 0, 0.07]}><planeGeometry args={[w, h]} /><meshBasicMaterial map={tex} transparent depthWrite={false} /></mesh>
			{think ? [0, 1].map((i) => <M key={i} g="sphere" a={[0.09 - i * 0.03]} p={[-0.25 - i * 0.12, -h / 2 - 0.16 - i * 0.16, 0]} c="#dfe5ff" />)
				: <M g="cone" a={[0.14, 0.3, 4]} p={[-0.2, -h / 2 - 0.1, 0]} r={[0, 0, PI]} s={[1, 1, 0.3]} c="#ffffff" />}
		</group>
	);
};

export const Actor: React.FC<{st: ActorState}> = ({st}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;
	const w = WHO[st.who] ?? WHO.other;
	const [lrz, lrx, rrz, rrx, lean, crouch] = st.pose;
	const [brow, mouth, open, eye, tilt, grey, tremble] = st.mood;
	const seed = (st.who.charCodeAt(0) + st.who.length) * 1.3;
	const walk = st.walk ?? 0;
	const bob = walk ? Math.abs(sin(t * 9)) * 0.06 : sin(t * 1.8 + seed) * 0.02;
	const jx = tremble * sin(t * 31 + seed) * 0.012;
	const blink = (t * 0.37 + seed) % 1 < 0.035 ? 0.1 : 1;
	const body = new THREE.Color(w.c).lerp(new THREE.Color('#8a8fa3'), grey).getStyle();
	const skin = new THREE.Color('#f6dcc4').lerp(new THREE.Color('#c9c4c0'), grey * 0.6).getStyle();
	const wv = st.moodName === 'happy' || st.moodName === 'proud' ? 0 : 0;
	const legSw = walk ? sin(t * 9) * 0.7 : 0;
	const sc = (st.s ?? 1) * (w.scale ?? 1);
	const sayPop = st.say ? ez((frame - (st.sayT ?? 0)) / 8) : 0;
	const mag = Math.max(0.18, Math.abs(mouth));
	const auraName = st.aura ?? (st.moodName === 'storm' ? 'sparks' : st.moodName === 'love' ? 'hearts' : st.moodName === 'tired' ? 'zzz' : st.moodName === 'angry' ? 'steam' : '');
	return (
		<group position={[st.x + jx, -1.6 + (st.y ?? 0), st.z ?? 0]} scale={sc}>
			<mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.012, 0]}><circleGeometry args={[0.6, 32]} /><meshBasicMaterial color="#000" transparent opacity={0.26} depthWrite={false} /></mesh>
			<group rotation={[0, st.face ?? 0, 0]}>
				<group position={[0, bob - crouch * 0.42, 0]} rotation={[lean, 0, 0]}>
					{[-1, 1].map((sd) => (
						<group key={sd} position={[sd * 0.17, 0.5, 0]} rotation={[crouch * -1.45 + sd * legSw, 0, 0]}>
							<M g="cap" a={[0.115, 0.3]} p={[0, -0.25, 0]} c="#2b3050" />
							<M g="sphere" a={[0.13]} p={[0, -0.47, 0.06]} s={[1, 0.6, 1.5]} c="#1b2040" />
						</group>
					))}
					<M g="cap" a={[0.37, 0.5]} p={[0, 1.02, 0]} c={body} />
					{[-1, 1].map((sd) => {
						const rz = sd < 0 ? lrz : rrz, rx = (sd < 0 ? lrx : rrx) + (walk ? -sd * legSw * 0.6 : 0);
						const wav = sd > 0 && rrz > 2.4 && lrz < 1 ? sin(t * 9) * 0.3 : 0;
						return (
							<group key={sd} position={[sd * 0.41, 1.33, 0]} rotation={[rx, 0, sd * (rz + wav)]}>
								<M g="cap" a={[0.09, 0.42]} p={[0, -0.27, 0]} c={body} />
								<M g="sphere" a={[0.105]} p={[0, -0.58, 0]} c={skin} />
								{sd > 0 && st.hold === 'phone' ? <M g="box" a={[0.16, 0.28, 0.04]} p={[0, -0.66, 0.06]} c="#1b2040" e={0.2} /> : null}
								{sd > 0 && st.hold === 'ice' ? <M g="box" a={[0.2, 0.2, 0.2]} p={[0, -0.7, 0]} c="#bfe9ff" o={0.8} /> : null}
								{sd > 0 && st.hold === 'paper' ? <M g="box" a={[0.34, 0.44, 0.02]} p={[0, -0.72, 0.06]} c="#fff" /> : null}
								{sd > 0 && st.hold === 'cup' ? <M g="cyl" a={[0.1, 0.08, 0.18]} p={[0, -0.7, 0.04]} c="#e08a2e" /> : null}
								{sd > 0 && st.hold === 'heart' ? <group position={[0, -0.75, 0.05]} scale={0.3}><Obj k="heart" t={t} /></group> : null}
							</group>
						);
					})}
					<group position={[0, 1.84, 0]} rotation={[tilt, 0, sin(t * 0.9 + seed) * 0.03]}>
						<M g="sphere" a={[0.36]} c={skin} rough={0.65} />
						<M g="sphere" a={[0.385]} p={[0, 0.07, -0.06]} s={[1, 0.82, 1]} c={w.hair} rough={0.9} />
						{w.style === 'long' ? <M g="sphere" a={[0.36]} p={[0, -0.2, -0.17]} s={[1.05, 1.35, 0.6]} c={w.hair} rough={0.9} /> : null}
						{w.style === 'bun' ? <M g="sphere" a={[0.17]} p={[0, 0.42, -0.12]} c={w.hair} rough={0.9} /> : null}
						{[-1, 1].map((sd) => (
							<group key={sd}>
								<M g="sphere" a={[0.046]} p={[sd * 0.13, 0.03, 0.335]} s={[1, eye * blink, 1]} c="#1b1e33" basic />
								<M g="box" a={[0.13, 0.028, 0.02]} p={[sd * 0.13, 0.16 - Math.abs(brow) * 0.02, 0.35]} r={[0, 0, -sd * brow]} c={w.hair} />
								{grey < 0.3 && (st.moodName === 'ashamed' || st.moodName === 'love') ? <M g="sphere" a={[0.07]} p={[sd * 0.22, -0.08, 0.28]} s={[1, 0.6, 0.4]} c="#f08a8a" o={0.7} /> : null}
							</group>
						))}
						{open > 0.25 ? <M g="sphere" a={[0.07]} p={[0, -0.15, 0.33]} s={[1, open * 1.3, 0.5]} c="#3a1f24" basic />
							: <M g="torus" a={[0.1, 0.017, PI]} p={[0, -0.14 + (mouth > 0 ? 0.05 : -0.04) * mag, 0.335]} s={[1, -Math.sign(mouth || 1) * mag, 1]} c="#3a1f24" basic />}
						{w.glasses ? [-1, 1].map((sd) => <M key={sd} g="torus" a={[0.085, 0.013]} p={[sd * 0.13, 0.03, 0.36]} c="#1b2040" />) : null}
					</group>
				</group>
			</group>
			{auraName === 'sparks' ? Array.from({length: 14}, (_, i) => { const a = t * (1.6 + (i % 5) * 0.5) + i * 1.9; const r = 0.7 + (i % 4) * 0.15; return <M key={i} g="sphere" a={[0.045 + (i % 3) * 0.02]} p={[cos(a) * r, 1.6 + sin(a * 1.3 + i) * 0.6, sin(a) * r]} c={i % 2 ? '#e2574f' : '#f2a65a'} e={0.6} />; }) : null}
			{auraName === 'hearts' ? [0, 1, 2].map((i) => { const ph = (t * 0.45 + i / 3) % 1; return <group key={i} position={[-0.5 + i * 0.5 + sin(ph * 5 + i) * 0.1, 2.3 + ph * 1.0, 0.2]} scale={0.22 * (1 - ph * 0.5)}><Obj k="heart" t={t} /></group>; }) : null}
			{auraName === 'steam' ? [0, 1, 2].map((i) => { const ph = (t * 0.9 + i / 3) % 1; return <M key={i} g="sphere" a={[0.1 + ph * 0.1]} p={[-0.25 + i * 0.25, 2.35 + ph * 0.6, 0]} c="#e2574f" o={0.7 * (1 - ph)} />; }) : null}
			{auraName === 'zzz' ? <group position={[0.55, 2.7, 0]} scale={0.6}><Obj k="zzz" t={t} /></group> : null}
			{auraName === 'rain' || auraName === 'cloud' || auraName === 'bolt' ? <group position={[0, 3.0, 0]} scale={0.75}><Obj k="cloud" t={t} v={auraName === 'cloud' ? 0.5 : 1} w={auraName === 'bolt' ? 1 : 0} c={auraName === 'cloud' ? '#555b7a' : undefined} /></group> : null}
			{auraName === 'sun' ? <group position={[0.2, 3.0, -0.2]} scale={0.7}><Obj k="sun" t={t} /></group> : null}
			{auraName === 'q' ? <group position={[0.1, 2.85, 0]} scale={0.5}><Obj k="q" t={t} /></group> : null}
			{auraName === 'ex' ? <group position={[0.1, 2.85, 0]} scale={0.5}><Obj k="ex" t={t} /></group> : null}
			{auraName === 'bulb' ? <group position={[0.1, 2.9, 0]} scale={0.5}><Obj k="bulb" t={t} v={1} /></group> : null}
			{auraName === 'glow' ? <M g="torus" a={[1.25 + sin(t * 2) * 0.04, 0.035]} p={[0, 1.15, -0.3]} c="#ffd27d" e={1.2} /> : null}
			{auraName === 'shield' ? <M g="sphere" a={[1.45]} p={[0, 1.15, 0]} c="#7fd6ff" o={0.16 + sin(t * 2) * 0.03} /> : null}
			{auraName === 'fog' ? [0, 1, 2, 3].map((i) => <M key={i} g="sphere" a={[0.5]} p={[sin(t * 0.5 + i * 1.7) * 0.7, 1.1 + cos(t * 0.4 + i) * 0.7, 0.5]} c="#aab0c8" o={0.28} />) : null}
			{st.say && sayPop > 0 ? <Bubble text={st.say} pop={sayPop} think={st.think} /> : null}
		</group>
	);
};

/** Static actor for use inside other scenes. */
export const Toonie: React.FC<{who: string; x: number; y?: number; z?: number; s?: number; mood?: string; pose?: string; face?: number; aura?: string}> = (p) => (
	<Actor st={{who: p.who, x: p.x, y: p.y, z: p.z, s: p.s, face: p.face, pose: POSE[p.pose ?? 'down'], mood: MOOD[p.mood ?? 'calm'], moodName: p.mood ?? 'calm', aura: p.aura}} />
);

// --- timeline helpers --------------------------------------------------------
type Beat = {f: number; [k: string]: any};
function hist(beats: Beat[], id: string, key: string, init: any, f: number) {
	let prev = init, cur = init, t0 = -99999;
	for (const b of beats) {
		if (b.f > f) break;
		const v = b[id]?.[key];
		if (v !== undefined) { prev = cur; cur = v; t0 = b.f; }
	}
	return {prev, cur, t0};
}
const num = (beats: Beat[], id: string, key: string, init: number, f: number, dur: number) => {
	const h = hist(beats, id, key, init, f);
	return lerp(h.prev, h.cur, ez((f - h.t0) / dur));
};

const Sets: React.FC<{name: string; t: number}> = ({name, t}) => {
	const floor = (c: string) => <mesh rotation={[-PI / 2, 0, 0]} position={[0, -1.62, -1]}><circleGeometry args={[9.5, 72]} /><meshStandardMaterial color={c} roughness={0.95} /></mesh>;
	switch (name) {
		case 'room': return <>{floor('#3d3560')}<M g="box" a={[17, 7, 0.2]} p={[0, 1.6, -4.2]} c="#313b72" rough={1} />
			<group position={[-4.2, 1.6, -4]}><M g="box" a={[2.2, 2.2, 0.1]} c="#f7f4ea" /><M g="box" a={[1.95, 1.95, 0.12]} c="#7fb9e6" e={0.25} /><M g="box" a={[0.08, 2, 0.14]} c="#f7f4ea" /><M g="box" a={[2, 0.08, 0.14]} c="#f7f4ea" /></group>
			<group position={[4.6, -0.9, -3.4]} scale={0.9}><Obj k="plant" t={t} v={0.8} /></group></>;
		case 'night': return <>{floor('#221f3d')}<M g="box" a={[17, 7, 0.2]} p={[0, 1.6, -4.2]} c="#1c2148" rough={1} />
			<group position={[-4.2, 1.6, -4]}><M g="box" a={[2.2, 2.2, 0.1]} c="#c9c6bb" /><M g="box" a={[1.95, 1.95, 0.12]} c="#141a3a" /><group position={[0.3, 0.3, 0.1]} scale={0.6}><Obj k="moon" t={t} /></group></group></>;
		case 'park': return <>{floor('#2f6b4f')}<M g="box" a={[30, 12, 0.2]} p={[0, 3, -9]} c="#2c4a8a" rough={1} />
			<group position={[-5.2, 2.6, -6]} scale={1.2}><Obj k="sun" t={t} /></group>
			{[[-4.6, -3.4, 1.5], [4.9, -3.8, 1.8], [2.6, -5, 1.3], [-2.2, -5.4, 1.4]].map((q, i) => <group key={i} position={[q[0], -1.6 + q[2] * 0.82, q[1]]} scale={q[2]}><Obj k="tree" t={t} /></group>)}</>;
		case 'clinic': return <>{floor('#2e4a5a')}<M g="box" a={[17, 7, 0.2]} p={[0, 1.6, -4.2]} c="#28506a" rough={1} />
			<group position={[4.4, -0.9, -3.4]}><Obj k="plant" t={t} v={1} /></group><group position={[-4.3, 1.7, -4]} scale={1.1}><Obj k="clock" t={t} /></group></>;
		case 'sea': return <>{Array.from({length: 5}, (_, r) => <group key={r} position={[0, -1.75 - r * 0.02, -r * 1.3 + 0.5]}>{Array.from({length: 17}, (_, i) => <M key={i} g="sphere" a={[0.55]} p={[(i - 8) * 0.72 + (r % 2) * 0.36, sin(t * 1.8 + i * 0.6 + r) * 0.14, 0]} c={(i + r) % 2 ? '#2f8bd0' : '#3aa3dc'} rough={0.25} />)}</group>)}<group position={[4.6, 2.5, -6]}><Obj k="sun" t={t} /></group></>;
		case 'floor': return floor('#262e5c');
		default: return null;
	}
};

const Chip: React.FC<{text: string; f0: number}> = ({text, f0}) => {
	const frame = useCurrentFrame();
	const pop = ez((frame - f0) / 9);
	const w = Math.min(8.5, text.length * 0.2 + 0.9), h = 0.66;
	const tex = useMemo(() => makeLabel({title: text, w, h, color: '#ffffff', weight: 800, maxFs: 80}), [text]);
	const geo = useMemo(() => cardGeo(w, h, 0.12), [w]);
	return (
		<group position={[0, 1.98 + (1 - pop) * 0.4, 1]} scale={pop * 0.92}>
			<mesh geometry={geo}><meshStandardMaterial color="#141a3a" roughness={0.6} /></mesh>
			<mesh position={[0, 0, 0.09]}><planeGeometry args={[w, h]} /><meshBasicMaterial map={tex} transparent depthWrite={false} /></mesh>
			<M g="box" a={[w * 0.6, 0.05, 0.02]} p={[0, -h / 2 + 0.04, 0.09]} c="#2bb3a3" e={0.6} />
		</group>
	);
};

export const Toon: React.FC = () => {
	const {seg} = useSeg();
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;
	const at = useAt();
	const p = seg.props;
	const beats: Beat[] = useMemo(() => (p.beats ?? []).map((b: any, i: number) => ({...b, f: b.at === undefined ? 0 : at(b.at, 0.1 + (0.8 * i) / Math.max(1, p.beats.length))})).sort((a: Beat, b: Beat) => a.f - b.f), [seg]);
	const actors = Object.entries<any>(p.actors ?? {});
	const objs = Object.entries<any>(p.objs ?? {});
	const lab = hist(beats.map((b) => ({f: b.f, _: b.label === undefined ? {} : {label: b.label}})), '_', 'label', p.label ?? '', frame);
	const cx = num(beats, 'cam', 'x', 0, frame, fps * 1.4), cy = num(beats, 'cam', 'y', 0, frame, fps * 1.4), cz = num(beats, 'cam', 'zoom', 1, frame, fps * 1.4);
	return (
		<Stage>
			<group scale={cz} position={[-cx * cz, -cy * cz, 0]}>
				<Sets name={p.set ?? 'floor'} t={t} />
				{objs.map(([id, o]) => {
					const sh = hist(beats, id, 'show', o.show ?? true, frame);
					const pop = sh.cur ? ez((frame - Math.max(sh.t0, 0)) / 10) : 1 - ez((frame - sh.t0) / 8);
					if (pop <= 0.001) return null;
					const g = (k: string, d: number, dur = 0.9) => num(beats, id, k, o[k] ?? d, frame, fps * dur);
					const s = g('s', 1) * pop;
					const cap = hist(beats, id, 't', o.t ?? '', frame).cur;
					const kk = hist(beats, id, 'k', o.k, frame).cur;
					return (
						<group key={id} position={[g('x', 0), g('y', 0), g('z', 0)]}>
							<group scale={s} rotation={[0, g('ry', 0), g('rz', 0)]}><Obj k={kk} t={t} v={g('v', 0, o.vd ?? 1.4)} w={g('w', 0, 1.4)} c={o.c} n={g('n', 0, 0.4)} /></group>
							{cap ? <Text3 x={0} y={-1.05 * g('s', 1) - 0.12} z={0.3} w={3.2} h={0.42} title={cap} weight={700} opacity={pop} /> : null}
						</group>
					);
				})}
				{actors.map(([id, a]) => {
					const hx = hist(beats, id, 'x', a.x ?? 0, frame);
					const dist = Math.abs(hx.cur - hx.prev);
					const D = Math.max(0.6, dist / 2.3) * fps;
					const kx = cl((frame - hx.t0) / D);
					const walking = kx > 0 && kx < 1 && dist > 0.35;
					const hp = hist(beats, id, 'pose', a.pose ?? 'down', frame);
					const hm = hist(beats, id, 'mood', a.mood ?? 'calm', frame);
					const hs = hist(beats, id, 'say', a.say ?? '', frame);
					const hv = hist(beats, id, 'show', a.show ?? true, frame);
					const vis = hv.cur ? ez((frame - Math.max(hv.t0, 0)) / 9) : 1 - ez((frame - hv.t0) / 8);
					if (vis <= 0.001) return null;
					const faceT = num(beats, id, 'face', a.face ?? 0, frame, fps * 0.5);
					const st: ActorState = {
						who: a.who ?? id, x: lerp(hx.prev, hx.cur, ez(kx)), y: num(beats, id, 'y', a.y ?? 0, frame, fps * 0.8), z: num(beats, id, 'z', a.z ?? 0, frame, fps * 0.8),
						s: num(beats, id, 's', a.s ?? 1, frame, fps * 0.8) * vis,
						face: walking ? (hx.cur > hx.prev ? 1.2 : -1.2) : faceT,
						pose: lerpA(POSE[hp.prev] ?? POSE.down, POSE[hp.cur] ?? POSE.down, ez((frame - hp.t0) / (fps * 0.45))),
						mood: lerpA(MOOD[hm.prev] ?? MOOD.calm, MOOD[hm.cur] ?? MOOD.calm, ez((frame - hm.t0) / (fps * 0.5))),
						moodName: hm.cur, aura: hist(beats, id, 'aura', a.aura, frame).cur || undefined,
						say: hs.cur, sayT: hs.t0, think: hist(beats, id, 'think', a.think ?? false, frame).cur, hold: hist(beats, id, 'hold', a.hold ?? '', frame).cur, walk: walking ? 1 : 0,
					};
					return <Actor key={id} st={st} />;
				})}
			</group>
			{lab.cur ? <Chip key={lab.cur} text={lab.cur} f0={Math.max(lab.t0, 0)} /> : null}
		</Stage>
	);
};

/** Grid of animated 3D symbols with short captions, revealed as they are spoken. */
export const Icons: React.FC = () => {
	const {seg} = useSeg();
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;
	const at = useAt();
	const items: any[] = seg.props.items ?? [];
	const n = items.length;
	const rv = items.map((it, i) => at(it.at, 0.08 + (0.8 * i) / Math.max(1, n)));
	let act = -1;
	rv.forEach((r, i) => { if (frame >= r && (act < 0 || r >= rv[act])) act = i; });
	const rows = n <= 5 ? 1 : 2;
	const per = rows === 1 ? n : Math.ceil(n / 2);
	const sp = Math.min(3.5, 10.6 / per);
	const sc = rows === 1 ? Math.min(1.25, sp / 2.3) : Math.min(0.82, sp / 2.5);
	return (
		<Stage>
			{items.map((it, i) => {
				if (frame < rv[i]) return null;
				const row = rows === 1 ? 0 : Math.floor(i / per), col = rows === 1 ? i : i % per;
				const cnt = rows === 1 ? n : row === 0 ? per : n - per;
				const x = (col - (cnt - 1) / 2) * sp;
				const y = rows === 1 ? 0.55 : row === 0 ? 1.45 : -0.75;
				const pop = ez((frame - rv[i]) / 10);
				const a = act === i ? 1 : 0;
				const v = it.v === 'grow' ? cl((frame - rv[i]) / (fps * 2.2)) : it.v === 'pulse' ? 0.5 + 0.5 * sin(t * 2) : it.v ?? 0;
				return (
					<group key={i} position={[x, y, 0]}>
						<M g="cyl" a={[0.85 * sc, 0.85 * sc, 0.05]} p={[0, -0.95 * sc, 0]} c={PAL[i % PAL.length]} e={a ? 0.5 : 0.1} o={0.85} />
						<group scale={sc * pop * (1 + a * 0.12)} position={[0, sin(t * 1.4 + i) * 0.05, 0]} rotation={[0, a ? sin(t * 1.2) * 0.25 : 0, 0]}>
							{it.who ? <group position={[0, 0.75, 0]} scale={0.62}><Actor st={{who: it.who, x: 0, pose: POSE[it.pose ?? 'down'], mood: MOOD[it.mood ?? 'calm'], moodName: it.mood ?? 'calm', aura: it.aura}} /></group>
								: <Obj k={it.k} t={t} v={v} w={it.w ?? 0} c={it.c} n={it.n} />}
						</group>
						<Text3 x={0} y={-0.95 * sc - (it.s ? 0.5 : 0.36)} z={0.2} w={Math.min(sp - 0.08, 3.4)} h={it.s ? 0.72 : 0.5} title={it.t} sub={it.s} weight={700} opacity={pop} maxFs={rows === 1 ? 54 : 44} />
					</group>
				);
			})}
		</Stage>
	);
};

// --- HUD (drawn in WebGL so text never flickers between frames) -----------------
function capTex(text: string) {
	const H = 96, c = document.createElement('canvas');
	const ctx = c.getContext('2d')!;
	ctx.font = `500 46px ${FONT}`;
	const tw = Math.ceil(ctx.measureText(text).width);
	c.width = tw + 72; c.height = H;
	const x = c.getContext('2d')!;
	x.fillStyle = 'rgba(10,13,32,0.78)';
	x.beginPath(); (x as any).roundRect(0, 0, c.width, H, 22); x.fill();
	x.font = `500 46px ${FONT}`; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center';
	x.fillText(text, c.width / 2, H / 2 + 2);
	const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
	return {tex, w: c.width / H};
}
const HudPlane: React.FC<{tex: THREE.Texture; x: number; y: number; w: number; h: number; op?: number}> = ({tex, x, y, w, h, op = 1}) => (
	<mesh position={[x, y, 0]} renderOrder={999}><planeGeometry args={[w, h]} /><meshBasicMaterial map={tex} transparent opacity={op} depthTest={false} depthWrite={false} /></mesh>
);
export const Hud: React.FC<{caption?: string; heading?: string; mark?: string}> = ({caption, heading, mark}) => {
	const frame = useCurrentFrame();
	const cap = useMemo(() => (caption ? capTex(caption) : null), [caption]);
	const head = useMemo(() => (heading ? makeLabel({title: heading, w: 8, h: 0.44, align: 'left', weight: 800, maxFs: 96}) : null), [heading]);
	const mk = useMemo(() => (mark ? makeLabel({title: mark, w: 3.2, h: 0.24, align: 'right', weight: 600, color: '#8f99cf'}) : null), [mark]);
	const ho = interpolate(frame, [4, 16], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	return (
		<group position={[0, 0.02, 0.01]}>
			{head ? <><HudPlane tex={head} x={-5.5 + 4 + 0.1} y={2.88} w={8} h={0.44} op={ho} /><mesh position={[-5.52, 2.88, 0]} renderOrder={999}><planeGeometry args={[0.07, 0.4]} /><meshBasicMaterial color="#2bb3a3" depthTest={false} transparent opacity={ho} /></mesh></> : null}
			{mk ? <HudPlane tex={mk} x={5.5 - 1.6} y={2.9} w={3.2} h={0.24} /> : null}
			{cap ? <HudPlane tex={cap.tex} x={0} y={-2.78} w={0.42 * cap.w} h={0.42} /> : null}
		</group>
	);
};
