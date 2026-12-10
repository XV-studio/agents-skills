import * as THREE from 'three';
import React, {createContext, useContext, useMemo} from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';

export const PAL = ['#1f9d8f', '#6474d6', '#e08a2e', '#e2574f', '#9a5fc9', '#2f8bd0', '#d4699a', '#4c9f4a', '#b98a1f'];
export const FONT = 'Inter, "DejaVu Sans", sans-serif';

export type Item = {t: string; s?: string; at?: string; [k: string]: any};
export type Sentence = {text: string; start: number; end: number; c0: number; c1: number};
export type SegTiming = {start: number; end: number; sentences: Sentence[]};
export type Segment = {scene: string; heading?: string; text: string; props: any};

type Ctx = {seg: Segment; timing: SegTiming; dur: number};
export const SegCtx = createContext<Ctx>(null as any);
export const useSeg = () => useContext(SegCtx);

/** Frame (relative to segment start) at which a keyword is spoken. */
export function useAt() {
	const {seg, timing, dur} = useSeg();
	const {fps} = useVideoConfig();
	return (key: string | undefined, fallbackFrac: number) => {
		if (key) {
			const idx = seg.text.toLowerCase().indexOf(key.toLowerCase());
			if (idx >= 0) {
				const s = timing.sentences.find((x) => idx >= x.c0 && idx < x.c1) ?? timing.sentences[0];
				const f = (idx - s.c0) / Math.max(1, s.c1 - s.c0);
				const t = s.start + f * (s.end - s.start) - timing.start - 0.25;
				return Math.max(4, Math.round(t * fps));
			}
		}
		return Math.round(fallbackFrac * dur);
	};
}

export function useReveals(items: Item[]) {
	const at = useAt();
	return items.map((it, i) => at(it.at, 0.08 + (0.8 * i) / Math.max(1, items.length)));
}

/** index of the most recently revealed item, or -1 */
export const activeIndex = (reveals: number[], frame: number) => {
	let a = -1;
	reveals.forEach((r, i) => {
		if (frame >= r && (a < 0 || r >= reveals[a])) a = i;
	});
	return a;
};

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
	const out: string[] = [];
	for (const para of text.split('\n')) {
		let line = '';
		for (const w of para.split(' ')) {
			const test = line ? line + ' ' + w : w;
			if (ctx.measureText(test).width > maxW && line) {
				out.push(line);
				line = w;
			} else line = test;
		}
		out.push(line);
	}
	return out;
}

const PX = 230;
export function makeLabel(o: {title: string; sub?: string; w: number; h: number; align?: 'center' | 'left' | 'right'; color?: string; weight?: number; maxFs?: number}) {
	const W = Math.round(o.w * PX), H = Math.round(o.h * PX);
	const c = document.createElement('canvas');
	c.width = W; c.height = H;
	const ctx = c.getContext('2d')!;
	const padX = Math.min(W * 0.07, 40), padY = H * 0.1;
	const maxW = W - padX * 2, maxH = H - padY * 2;
	const align = o.align ?? 'center';
	const weight = o.weight ?? 700;
	const inline = !!o.sub && o.h / o.w < 0.1;
	let fs = Math.min(H * 0.5, o.maxFs ?? 92);
	let tl: string[] = [], sl: string[] = [], fs2 = 0;
	for (;;) {
		fs2 = Math.max(fs * 0.68, 26);
		ctx.font = `${weight} ${fs}px ${FONT}`;
		if (inline) {
			const tw = ctx.measureText(o.title + '   ').width;
			ctx.font = `400 ${fs2}px ${FONT}`;
			if (tw + ctx.measureText(o.sub!).width <= maxW && fs * 1.2 <= maxH) break;
		} else {
			tl = wrapLines(ctx, o.title, maxW);
			ctx.font = `400 ${fs2}px ${FONT}`;
			sl = o.sub ? wrapLines(ctx, o.sub, maxW) : [];
			const total = tl.length * fs * 1.14 + (sl.length ? fs * 0.3 + sl.length * fs2 * 1.22 : 0);
			const widest = Math.max(...tl.map((l) => { ctx.font = `${weight} ${fs}px ${FONT}`; return ctx.measureText(l).width; }));
			if (total <= maxH && widest <= maxW) break;
		}
		fs *= 0.93;
		if (fs < 14) break;
	}
	ctx.fillStyle = o.color ?? '#ffffff';
	ctx.textBaseline = 'middle';
	if (inline) {
		ctx.textAlign = 'left';
		ctx.font = `${weight} ${fs}px ${FONT}`;
		ctx.fillText(o.title, padX, H / 2);
		const tw = ctx.measureText(o.title + '   ').width;
		ctx.globalAlpha = 0.88;
		ctx.font = `400 ${fs2}px ${FONT}`;
		ctx.fillText(o.sub!, padX + tw, H / 2 + fs * 0.04);
	} else {
		ctx.textAlign = align;
		const x = align === 'center' ? W / 2 : align === 'left' ? padX : W - padX;
		const total = tl.length * fs * 1.14 + (sl.length ? fs * 0.3 + sl.length * fs2 * 1.22 : 0);
		let y = H / 2 - total / 2 + (fs * 1.14) / 2;
		ctx.font = `${weight} ${fs}px ${FONT}`;
		for (const l of tl) { ctx.fillText(l, x, y); y += fs * 1.14; }
		if (sl.length) {
			y += fs * 0.3 - (fs * 1.14) / 2 + (fs2 * 1.22) / 2;
			ctx.globalAlpha = 0.88;
			ctx.font = `400 ${fs2}px ${FONT}`;
			for (const l of sl) { ctx.fillText(l, x, y); y += fs2 * 1.22; }
		}
	}
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 4;
	return tex;
}

const geoCache = new Map<string, THREE.BufferGeometry>();
export function cardGeo(w: number, h: number, d: number) {
	const k = `${w.toFixed(3)}|${h.toFixed(3)}|${d}`;
	if (geoCache.has(k)) return geoCache.get(k)!;
	const r = Math.min(0.16, h * 0.28), x = -w / 2, y = -h / 2;
	const s = new THREE.Shape();
	s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
	s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
	s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
	s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
	const g = new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3, curveSegments: 8});
	g.translate(0, 0, -d / 2);
	geoCache.set(k, g);
	return g;
}

export const Text3: React.FC<{x: number; y: number; z?: number; w: number; h: number; title: string; sub?: string; align?: any; color?: string; weight?: number; opacity?: number; maxFs?: number}> = (p) => {
	const tex = useMemo(() => makeLabel(p), [p.title, p.sub, p.w, p.h, p.align, p.color]);
	return (
		<mesh position={[p.x, p.y, p.z ?? 0]}>
			<planeGeometry args={[p.w, p.h]} />
			<meshBasicMaterial map={tex} transparent opacity={p.opacity ?? 1} depthWrite={false} />
		</mesh>
	);
};

export const usePop = (t0: number, damping = 13) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	if (frame < t0) return 0;
	return spring({frame: frame - t0, fps, config: {damping, mass: 0.6, stiffness: 120}});
};

export const Card: React.FC<{x: number; y: number; z?: number; w: number; h: number; title: string; sub?: string; color: string; t0: number; active?: boolean; align?: any; depth?: number; maxFs?: number; ink?: string}> = (p) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const s = usePop(p.t0);
	const d = p.depth ?? 0.14;
	const tex = useMemo(() => makeLabel({...p, color: p.ink ?? '#ffffff'}), [p.title, p.sub, p.w, p.h, p.align, p.ink]);
	const geo = useMemo(() => cardGeo(p.w, p.h, d), [p.w, p.h, d]);
	const lift = spring({frame: frame - p.t0, fps, config: {damping: 200}, durationInFrames: 12});
	if (frame < p.t0) return null;
	const a = p.active ? 1 : 0;
	const float = Math.sin(frame / fps * 1.1 + p.x * 1.7 + p.y) * 0.025;
	return (
		<group position={[p.x, p.y + (1 - lift) * -0.5 + float, (p.z ?? 0) + a * 0.22]} scale={s * (1 + a * 0.04)} rotation={[(1 - s) * -0.7, 0, 0]}>
			<mesh geometry={geo}>
				<meshStandardMaterial color={p.color} roughness={0.55} metalness={0.05} emissive={p.color} emissiveIntensity={a ? 0.22 : 0} />
			</mesh>
			<mesh position={[0, 0, d / 2 + 0.03]}>
				<planeGeometry args={[p.w, p.h]} />
				<meshBasicMaterial map={tex} transparent depthWrite={false} />
			</mesh>
		</group>
	);
};

export type Mood = 'calm' | 'storm' | 'sad' | 'warm';
export const Figure: React.FC<{x: number; y?: number; z?: number; color: string; mood?: Mood; scale?: number; seed?: number; turn?: number; t0?: number}> = ({x, y = -1.6, z = 0, color, mood = 'calm', scale = 1, seed = 0, turn = 0, t0 = 0}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;
	const s = usePop(t0, 12);
	if (frame < t0) return null;
	const bob = mood === 'storm' ? Math.sin(t * 9 + seed) * 0.02 : Math.sin(t * 1.7 + seed) * 0.035;
	const jx = mood === 'storm' ? Math.sin(t * 27 + seed) * 0.018 : 0;
	const headTilt = mood === 'sad' ? 0.42 : mood === 'storm' ? Math.sin(t * 3 + seed) * 0.12 : Math.sin(t * 0.9 + seed) * 0.05;
	const squash = mood === 'sad' ? 0.93 : 1;
	const sparks = mood === 'storm' ? Array.from({length: 16}, (_, i) => {
		const a = t * (1.6 + (i % 5) * 0.5) + i * 1.9 + seed;
		const r = 0.75 + (i % 4) * 0.16;
		return <mesh key={i} position={[Math.cos(a) * r, 1.55 + Math.sin(a * 1.3 + i) * 0.55, Math.sin(a) * r]}>
			<sphereGeometry args={[0.05 + (i % 3) * 0.022, 10, 10]} />
			<meshStandardMaterial color={i % 2 ? '#ef6f6c' : '#f2a65a'} emissive={i % 2 ? '#ef6f6c' : '#f2a65a'} emissiveIntensity={0.5} />
		</mesh>;
	}) : null;
	const cloud = mood === 'storm' || mood === 'sad' ? (
		<group position={[0, 2.75 + Math.sin(t * 1.2 + seed) * 0.04, 0]}>
			{[[-0.32, 0, 0.3], [0, 0.12, 0.36], [0.34, 0, 0.3]].map((c, i) => (
				<mesh key={i} position={[c[0], c[1], 0]}><sphereGeometry args={[c[2], 20, 20]} /><meshStandardMaterial color={mood === 'storm' ? '#4a4f6a' : '#7d86a8'} roughness={1} /></mesh>
			))}
		</group>
	) : null;
	const halo = mood === 'warm' ? (
		<mesh position={[0, 1.1, -0.3]}><torusGeometry args={[1.05 + Math.sin(t * 2 + seed) * 0.04, 0.035, 12, 60]} /><meshStandardMaterial color="#ffd27d" emissive="#ffd27d" emissiveIntensity={1.4} /></mesh>
	) : null;
	return (
		<group position={[x + jx, y, z]} scale={scale * s} rotation={[0, turn, 0]}>
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><circleGeometry args={[0.62, 32]} /><meshBasicMaterial color="#000" transparent opacity={0.28} /></mesh>
			<group position={[0, bob, 0]} scale={[1, squash, 1]}>
				<mesh position={[0, 0.78, 0]}><capsuleGeometry args={[0.42, 0.62, 10, 28]} /><meshStandardMaterial color={color} roughness={0.5} /></mesh>
				{[-1, 1].map((sd) => (
					<mesh key={sd} position={[sd * 0.5, 0.92, 0.02]} rotation={[0, 0, sd * (mood === 'sad' ? 0.08 : 0.28)]}><capsuleGeometry args={[0.095, 0.46, 6, 14]} /><meshStandardMaterial color={color} roughness={0.5} /></mesh>
				))}
				<group position={[0, 1.78, 0]} rotation={[headTilt, 0, 0]}>
					<mesh><sphereGeometry args={[0.37, 32, 32]} /><meshStandardMaterial color="#f6dcc4" roughness={0.6} /></mesh>
					{[-1, 1].map((sd) => (
						<mesh key={sd} position={[sd * 0.13, 0.03, 0.335]} scale={[1, mood === 'sad' ? 0.6 : 1, 1]}><sphereGeometry args={[0.045, 12, 12]} /><meshBasicMaterial color="#1b1e33" /></mesh>
					))}
				</group>
			</group>
			{sparks}{cloud}{halo}
		</group>
	);
};

export const Stage: React.FC<{children: React.ReactNode; floor?: boolean}> = ({children, floor}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;
	return (
		<>
			<ambientLight intensity={1.15} />
			<directionalLight position={[4, 8, 7]} intensity={1.9} />
			<directionalLight position={[-6, 2, 3]} intensity={0.7} color="#9fb4ff" />
			<group rotation={[Math.sin(t * 0.21) * 0.012, Math.sin(t * 0.27) * 0.045, 0]}>
				{[0, 1, 2, 3, 4, 5].map((i) => (
					<mesh key={i} position={[-7 + i * 2.9 + Math.sin(t * 0.2 + i) * 0.4, 2.6 - (i % 3) * 2.3 + Math.cos(t * 0.17 + i * 2) * 0.3, -6 - (i % 2) * 2]}>
						<sphereGeometry args={[0.55 + (i % 3) * 0.25, 24, 24]} />
						<meshStandardMaterial color={PAL[i % PAL.length]} transparent opacity={0.16} roughness={1} />
					</mesh>
				))}
				{floor ? <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.62, -1]}><circleGeometry args={[8.5, 72]} /><meshStandardMaterial color="#262e5c" roughness={0.9} /></mesh> : null}
				{children}
			</group>
		</>
	);
};

export function tube(points: THREE.Vector3[], radius: number) {
	if (points.length < 2) return null;
	return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), Math.max(8, points.length * 3), radius, 8, false);
}
