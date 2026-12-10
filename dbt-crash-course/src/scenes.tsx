import * as THREE from 'three';
import React, {useMemo} from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {activeIndex, Card, Figure, Item, PAL, Stage, Text3, tube, useAt, usePop, useReveals, useSeg} from './kit';
import {Icons, Toon, Toonie} from './toon';
import {Obj} from './objs';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const useT = () => { const f = useCurrentFrame(); const {fps} = useVideoConfig(); return {f, fps, t: f / fps}; };

const Title: React.FC = () => {
	const {seg} = useSeg();
	const {t, f} = useT();
	const p = seg.props;
	const o = (a: number) => interpolate(f, [a, a + 16], [0, 1], clamp);
	return (
		<Stage>
			<group position={[0, 0.3, -9]} scale={1.5} rotation={[0.5, t * 0.25, 0.2]}>
				<mesh><torusGeometry args={[2.3, 0.16, 20, 120]} /><meshStandardMaterial color="#1f9d8f" roughness={0.35} metalness={0.2} /></mesh>
				<mesh rotation={[Math.PI / 2, 0, 0]} position={[2.3, 0, 0]}><torusGeometry args={[2.3, 0.16, 20, 120]} /><meshStandardMaterial color="#e2574f" roughness={0.35} metalness={0.2} /></mesh>
			</group>
			{(p.cast ?? []).map((c: any, i: number) => <Toonie key={i} who={c.who} x={c.x} z={c.z ?? 0.5} s={c.s ?? 0.8} mood={c.mood} pose={c.pose} aura={c.aura} face={c.face} />)}
			{p.k ? <group position={[p.kx ?? 0, p.ky ?? -1.25, 0.5]} scale={(p.ks ?? 1) * interpolate(f, [20, 34], [0, 1], clamp)}><Obj k={p.k} t={t} v={p.kv ?? 1} w={p.kw ?? 0} /></group> : null}
			<Text3 x={0} y={2.05} z={1} w={9} h={0.34} title={(p.kicker ?? '').toUpperCase()} color="#9fe3da" weight={600} opacity={o(6)} />
			<Text3 x={0} y={1.15 + (1 - o(12)) * -0.25} z={1} w={10.4} h={1.25} title={p.title ?? ''} weight={800} opacity={o(12)} maxFs={230} />
			<Text3 x={0} y={0.2} z={1} w={9.4} h={0.5} title={p.subtitle ?? ''} color="#dfe5ff" weight={500} opacity={o(26)} />
		</Stage>
	);
};

const People: React.FC = () => {
	const {seg} = useSeg();
	const {f} = useT();
	const cast: any[] = seg.props.cast ?? [];
	const items: Item[] = seg.props.items ?? [];
	const rv = useReveals(items);
	const act = activeIndex(rv, f);
	const n = items.length;
	const w = Math.min(3.1, (10.4 - 0.25 * (n - 1)) / Math.max(1, n));
	const twoRows = n > 4;
	const perRow = twoRows ? Math.ceil(n / 2) : n;
	const cw = twoRows ? Math.min(3.1, (10.4 - 0.25 * (perRow - 1)) / perRow) : w;
	return (
		<Stage floor>
			{cast.map((c, i) => (
				<Figure key={i} x={(i - (cast.length - 1) / 2) * 2.1} color={c.color} mood={c.mood} seed={i * 2.1} t0={4 + i * 5} scale={cast.length === 1 ? 0.92 : 0.82} />
			))}
			{items.map((it, i) => {
				const row = twoRows ? Math.floor(i / perRow) : 0;
				const col = twoRows ? i % perRow : i;
				const cnt = twoRows ? (row === 0 ? perRow : n - perRow) : n;
				return <Card key={i} x={(col - (cnt - 1) / 2) * (cw + 0.25)} y={(twoRows ? 1.95 : 1.7) - row * 0.8} z={0.2} w={cw} h={0.66} title={it.t} sub={it.s} color={PAL[i % PAL.length]} t0={rv[i]} active={act === i} />;
			})}
		</Stage>
	);
};

const List: React.FC = () => {
	const {seg} = useSeg();
	const {f} = useT();
	const items: Item[] = seg.props.items ?? [];
	const rv = useReveals(items);
	const act = activeIndex(rv, f);
	const layout = seg.props.layout ?? 'column';
	const n = items.length;
	const cy = 0.2;
	const col = (i: number) => seg.props.color && layout === 'column' ? seg.props.color : PAL[i % PAL.length];
	const label = (it: Item, i: number) => (seg.props.numbered ? `${i + 1}. ${it.t}` : it.t);
	if (layout === 'row') {
		const g = 0.25, w = Math.min(2.8, (10.6 - g * (n - 1)) / n), h = 2.3;
		return <Stage>{items.map((it, i) => <Card key={i} x={(i - (n - 1) / 2) * (w + g)} y={cy} w={w} h={h} title={label(it, i)} sub={it.s} color={col(i)} t0={rv[i]} active={act === i} maxFs={64} />)}</Stage>;
	}
	if (layout === 'grid' || layout === 'grid2') {
		const cols = layout === 'grid2' ? 2 : 3, rows = Math.ceil(n / cols), g = 0.22;
		const w = layout === 'grid2' ? 5.0 : 3.35;
		const h = Math.min(layout === 'grid2' ? 1.8 : 1.3, (4.3 - g * (rows - 1)) / rows);
		return <Stage>{items.map((it, i) => {
			const r = Math.floor(i / cols), c = i % cols;
			return <Card key={i} x={(c - (cols - 1) / 2) * (w + g)} y={cy + ((rows - 1) / 2 - r) * (h + g)} w={w} h={h} title={label(it, i)} sub={it.s} color={col(i)} t0={rv[i]} active={act === i} maxFs={60} />;
		})}</Stage>;
	}
	const g = 0.17, h = Math.min(0.95, (4.4 - g * (n - 1)) / n), w = 8.8;
	return <Stage>{items.map((it, i) => <Card key={i} x={0} y={cy + ((n - 1) / 2 - i) * (h + g)} w={w} h={h} title={label(it, i)} sub={it.s} color={col(i)} t0={rv[i]} active={act === i} align="left" maxFs={58} />)}</Stage>;
};

const Acronym: React.FC = () => {
	const {seg} = useSeg();
	const {f} = useT();
	const items: Item[] = seg.props.items ?? [];
	const letters = (seg.props.word as string).replace(/\s/g, '').split('');
	const rv = useReveals(items);
	const act = activeIndex(rv, f);
	const n = items.length, g = 0.13, h = Math.min(0.9, (4.45 - g * (n - 1)) / n), w = 8.3;
	return (
		<Stage>
			{items.map((it, i) => {
				const y = 0.2 + ((n - 1) / 2 - i) * (h + g);
				return (
					<group key={i}>
						<Card x={-4.75} y={y} w={h} h={h} title="" color="#f7f4ea" t0={Math.max(2, rv[0] - 12 + i * 2)} active={act === i} depth={0.3} />
						<LetterInk x={-4.75} y={y} s={h} ch={letters[i] ?? ''} t0={Math.max(2, rv[0] - 12 + i * 2)} />
						<Card x={-4.75 + h / 2 + 0.2 + w / 2} y={y} w={w} h={h} title={it.t} sub={it.s} color={PAL[i % PAL.length]} t0={rv[i]} active={act === i} align="left" maxFs={54} />
					</group>
				);
			})}
		</Stage>
	);
};
const LetterInk: React.FC<{x: number; y: number; s: number; ch: string; t0: number}> = ({x, y, s, ch, t0}) => {
	const p = usePop(t0);
	if (!p) return null;
	return <Text3 x={x} y={y} z={0.42} w={s} h={s} title={ch} color="#1b2040" weight={800} maxFs={200} opacity={p} />;
};

const Curve: React.FC = () => {
	const {seg, dur} = useSeg();
	const {f, fps} = useT();
	const at = useAt();
	const lines: any[] = seg.props.lines ?? [];
	const ox = -4.6, oy = -1.5, W = 8.6, H = 3.5;
	const yv = (l: any, x: number) => {
		const u = x - 0.1;
		if (u <= 0) return 0.03;
		if (u < l.rise) { const k = u / l.rise; return 0.03 + (l.peak - 0.03) * (k * k * (3 - 2 * k)); }
		return 0.03 + (l.peak - 0.03) * Math.exp(-(u - l.rise) / l.decay);
	};
	return (
		<Stage>
			<mesh position={[ox + W / 2, oy, 0]}><boxGeometry args={[W + 0.1, 0.05, 0.05]} /><meshStandardMaterial color="#aab3e6" /></mesh>
			<mesh position={[ox, oy + H / 2, 0]}><boxGeometry args={[0.05, H + 0.1, 0.05]} /><meshStandardMaterial color="#aab3e6" /></mesh>
			<mesh position={[ox + W * 0.1, oy + H / 2, -0.05]}><boxGeometry args={[0.02, H, 0.02]} /><meshStandardMaterial color="#f2a65a" /></mesh>
			<Text3 x={ox + W * 0.1 + 0.75} y={oy + H + 0.15} w={1.6} h={0.3} title="trigger" color="#f2a65a" weight={600} />
			<Text3 x={ox + W - 0.5} y={oy - 0.25} w={1.6} h={0.3} title={seg.props.xLabel ?? ''} color="#aab3e6" weight={500} />
			<Text3 x={ox + 1.3} y={oy + H + 0.5} w={3} h={0.32} title={seg.props.yLabel ?? ''} color="#aab3e6" weight={500} align="left" />
			{lines.map((l, i) => {
				const t0 = at(l.at, 0.15 + 0.3 * i);
				const p = interpolate(f, [t0, t0 + Math.min(fps * 7, dur * 0.3)], [0, 1], clamp);
				return <CurveLine key={i} l={l} p={p} t0={t0} i={i} ox={ox} oy={oy} W={W} H={H} yv={yv} />;
			})}
		</Stage>
	);
};
const CurveLine: React.FC<any> = ({l, p, t0, i, ox, oy, W, H, yv}) => {
	const N = 90, k = Math.max(2, Math.round(p * N));
	const geo = useMemo(() => {
		if (p <= 0) return null;
		const pts = Array.from({length: k + 1}, (_, j) => { const x = j / N; return new THREE.Vector3(ox + x * W, oy + yv(l, x) * H, 0.05 + i * 0.05); });
		return tube(pts, 0.055);
	}, [k, p > 0]);
	if (!geo) return null;
	const xe = k / N;
	return (
		<>
			<mesh geometry={geo}><meshStandardMaterial color={l.color} emissive={l.color} emissiveIntensity={0.5} /></mesh>
			<mesh position={[ox + xe * W, oy + yv(l, xe) * H, 0.05 + i * 0.05]}><sphereGeometry args={[0.13, 20, 20]} /><meshStandardMaterial color="#fff" emissive={l.color} emissiveIntensity={1} /></mesh>
			<Card x={3.55} y={2.05 - i * 0.72} z={0.3} w={2.9} h={0.56} title={l.label} color={l.color} t0={t0} />
		</>
	);
};

const Balance: React.FC = () => {
	const {seg, dur} = useSeg();
	const {f, fps} = useT();
	const at = useAt();
	const p = seg.props;
	const tl = at(p.leftAt, 0.14), tr = at(p.rightAt, 0.32), tc = at(p.centerAt, 0.56);
	let ang = 0;
	if (f >= tl && f < tr) ang = interpolate(f, [tl, tl + fps * 1.2], [0, 0.2], clamp);
	else if (f >= tr && f < tc) ang = interpolate(f, [tr, tr + fps * 1.5], [0.2, -0.2], clamp);
	else if (f >= tc) { const u = (f - tc) / fps; ang = -0.2 * Math.exp(-u * 1.6) * Math.cos(u * 2.6); }
	return (
		<Stage floor>
			<mesh position={[0, -1.1, 0]}><coneGeometry args={[0.6, 1.0, 4]} /><meshStandardMaterial color="#aab3e6" roughness={0.4} /></mesh>
			<group position={[0, -0.55, 0]} rotation={[0, 0, ang]}>
				<mesh><boxGeometry args={[7.4, 0.14, 0.9]} /><meshStandardMaterial color="#f7f4ea" roughness={0.5} /></mesh>
				{f >= tl ? <mesh position={[-3.2, 0.57, 0]} scale={interpolate(f, [tl, tl + 10], [0, 1], clamp)}><sphereGeometry args={[0.5, 32, 32]} /><meshStandardMaterial color="#2bb3a3" roughness={0.35} /></mesh> : null}
				{f >= tr ? <mesh position={[3.2, 0.57, 0]} scale={interpolate(f, [tr, tr + 10], [0, 1], clamp)}><sphereGeometry args={[0.5, 32, 32]} /><meshStandardMaterial color="#ef6f6c" roughness={0.35} /></mesh> : null}
			</group>
			<Card x={-3.3} y={1.65} w={3.9} h={1.15} title={p.left} sub={p.leftSub} color="#1f9d8f" t0={tl} active={f < tr} />
			<Card x={3.3} y={1.65} w={3.9} h={1.15} title={p.right} sub={p.rightSub} color="#e2574f" t0={tr} active={f < tc} />
			<Card x={0} y={0.55} z={0.5} w={3.3} h={0.75} title={p.center} color="#e08a2e" t0={tc} active />
		</Stage>
	);
};

const Venn: React.FC = () => {
	const {seg} = useSeg();
	const {f, fps, t} = useT();
	const at = useAt();
	const p = seg.props;
	const tl = at(p.leftAt, 0.12), tr = at(p.rightAt, 0.3), tc = at(p.centerAt, 0.58);
	const dx = interpolate(f, [tc - fps * 2, tc], [2.5, 0.9], clamp);
	const pop = usePop(tl), pop2 = usePop(tr), pc = usePop(tc);
	return (
		<Stage>
			<mesh position={[-dx, -0.1, 0]} scale={pop * (1 + Math.sin(t * 1.5) * 0.015)}><sphereGeometry args={[1.45, 48, 48]} /><meshStandardMaterial color="#2bb3a3" transparent opacity={0.6} roughness={0.3} depthWrite={false} /></mesh>
			<mesh position={[dx, -0.1, 0]} scale={pop2 * (1 + Math.cos(t * 1.5) * 0.015)}><sphereGeometry args={[1.45, 48, 48]} /><meshStandardMaterial color="#f2a65a" transparent opacity={0.6} roughness={0.3} depthWrite={false} /></mesh>
			{pc > 0 ? <mesh position={[0, -0.1, 0.3]} scale={pc}><sphereGeometry args={[0.62, 32, 32]} /><meshStandardMaterial color="#fff" emissive="#ef6f6c" emissiveIntensity={0.9} transparent opacity={0.85} /></mesh> : null}
			<Card x={-3.4} y={2.0} w={3.7} h={1.0} title={p.left} sub={p.leftSub} color="#1f9d8f" t0={tl} active={f < tr} />
			<Card x={3.4} y={2.0} w={3.7} h={1.0} title={p.right} sub={p.rightSub} color="#e08a2e" t0={tr} active={f >= tr && f < tc} />
			<Card x={0} y={-1.85} z={0.4} w={4.6} h={0.75} title={p.center} sub={p.centerSub} color="#e2574f" t0={tc} active />
		</Stage>
	);
};

const Brain: React.FC = () => {
	const {seg} = useSeg();
	const {f, t} = useT();
	const items: Item[] = seg.props.items ?? [];
	const rv = useReveals(items);
	const lobes = [[-0.75, 0.55, 0.85], [0, 0.8, 0.95], [0.8, 0.55, 0.85], [-0.4, 0.05, 0.8], [0.55, 0.0, 0.8], [1.0, -0.45, 0.5]];
	const on = (r: string) => { const i = items.findIndex((x) => x.region === r); return i >= 0 && f >= rv[i]; };
	return (
		<Stage>
			<group position={[0, 0.1, 0]} rotation={[0, Math.sin(t * 0.4) * 0.15, 0]}>
				<mesh scale={[1.25, 1.3, 1.0]} position={[0.05, 0.15, 0]}><sphereGeometry args={[1.5, 48, 48]} /><meshStandardMaterial color="#dfe5ff" transparent opacity={0.13} depthWrite={false} /></mesh>
				{lobes.map((l, i) => <mesh key={i} position={[l[0], l[1], 0]}><sphereGeometry args={[l[2], 32, 32]} /><meshStandardMaterial color="#e9a3b4" roughness={0.7} transparent opacity={0.55} depthWrite={false} /></mesh>)}
				<mesh position={[0.15, -0.05, 0.35]} scale={on('amygdala') ? 1 + Math.sin(t * 9) * 0.18 : 0.8}><sphereGeometry args={[0.24, 24, 24]} /><meshStandardMaterial color="#ef4b4b" emissive="#ef4b4b" emissiveIntensity={on('amygdala') ? 2 : 0.2} /></mesh>
				<mesh position={[-1.05, 0.6, 0.35]} scale={[0.9, 1.1, 0.8]}><sphereGeometry args={[0.5, 24, 24]} /><meshStandardMaterial color="#4fa3e0" emissive="#4fa3e0" emissiveIntensity={on('pfc') ? 0.5 + Math.sin(t * 2) * 0.3 : 0.05} transparent opacity={on('pfc') ? 0.95 : 0.4} /></mesh>
			</group>
			{items.map((it, i) => (
				<Card key={i} x={it.region === 'pfc' ? -3.75 : 3.75} y={it.region === 'pfc' ? 1.5 : -0.9} w={3.4} h={1.15} title={it.t} sub={it.s} color={it.region === 'pfc' ? '#4fa3e0' : '#e2574f'} t0={rv[i]} active={activeIndex(rv, f) === i} />
			))}
		</Stage>
	);
};

const Pillars: React.FC = () => {
	const {seg, dur} = useSeg();
	const {f, fps} = useT();
	const at = useAt();
	const items: Item[] = seg.props.items ?? [];
	const rv = useReveals(items);
	const act = activeIndex(rv, f);
	const n = items.length, sp = 9.6 / n;
	const last = Math.max(...rv);
	const troof = at(seg.props.roofAt, 0) || Math.round(last + (dur - last) * 0.6);
	const roof = usePop(troof);
	return (
		<Stage floor>
			<mesh position={[0, -1.5, 0]}><boxGeometry args={[10.2, 0.34, 2]} /><meshStandardMaterial color="#f7f4ea" roughness={0.6} /></mesh>
			<Text3 x={0} y={-1.5} z={1.02} w={6} h={0.3} title={seg.props.base ?? ''} color="#1b2040" weight={600} />
			{items.map((it, i) => {
				const x = (i - (n - 1) / 2) * sp;
				const g = interpolate(f, [rv[i], rv[i] + fps * 0.7], [0, 1], clamp);
				return (
					<group key={i}>
						{g > 0 ? <mesh position={[x, -1.39 + 1.15 * g, -0.2]} scale={[1, g, 1]}><cylinderGeometry args={[0.36, 0.42, 2.3, 28]} /><meshStandardMaterial color={PAL[i % PAL.length]} roughness={0.45} /></mesh> : null}
						<Card x={x} y={-0.25} z={0.55} w={Math.min(2.3, sp - 0.15)} h={1.05} title={it.t} sub={it.s} color={PAL[i % PAL.length]} t0={rv[i] + 6} active={act === i && f < troof} maxFs={48} />
					</group>
				);
			})}
			{roof > 0 ? (
				<group position={[0, 1.1 + (1 - roof) * 1.5, -0.2]}>
					<mesh position={[0, 0.3, 0]}><boxGeometry args={[10.4, 0.9, 2.1]} /><meshStandardMaterial color="#f7f4ea" roughness={0.6} /></mesh>
				</group>
			) : null}
			<Card x={0} y={1.4} z={0.95} w={5.6} h={0.66} title={seg.props.roof ?? ''} color="#e2574f" t0={troof + 8} active />
		</Stage>
	);
};

const Bars: React.FC = () => {
	const {seg} = useSeg();
	const {f, fps} = useT();
	const items: Item[] = seg.props.items ?? [];
	const rv = useReveals(items);
	const n = items.length, rowH = Math.min(1.45, 4.4 / n), W = 9.4, x0 = -W / 2;
	return (
		<Stage>
			{items.map((it, i) => {
				const y = 0.2 + ((n - 1) / 2 - i) * rowH;
				const g = interpolate(f, [rv[i], rv[i] + fps * 1.3], [0, 1], {...clamp, easing: (x) => 1 - Math.pow(1 - x, 3)});
				const w = Math.max(0.02, (it.v / seg.props.max) * W * g);
				const color = it.color ?? seg.props.color ?? PAL[i % PAL.length];
				const vis = f >= rv[i];
				return (
					<group key={i}>
						<mesh position={[0, y - 0.18, -0.05]}><boxGeometry args={[W, 0.42, 0.1]} /><meshStandardMaterial color="#2a3263" roughness={0.9} /></mesh>
						{vis ? <mesh position={[x0 + w / 2, y - 0.18, 0.08]}><boxGeometry args={[w, 0.42, 0.3]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} roughness={0.4} /></mesh> : null}
						{vis ? <Text3 x={x0 + 3.5} y={y + 0.3} w={7} h={0.36} title={it.t} align="left" weight={600} opacity={g} /> : null}
						{vis ? <Text3 x={x0 + W - 1.5} y={y + 0.3} w={3} h={0.42} title={it.vLabel ?? String(it.v)} align="right" color={color} weight={800} opacity={g} /> : null}
					</group>
				);
			})}
		</Stage>
	);
};

const Path: React.FC = () => {
	const {seg} = useSeg();
	const {f, fps} = useT();
	const items: Item[] = seg.props.items ?? [];
	const rv = useReveals(items);
	const act = activeIndex(rv, f);
	const n = items.length;
	const pos = items.map((_, i) => new THREE.Vector3(n === 1 ? 0 : -(n >= 4 ? 3.95 : 3.6) + ((n >= 4 ? 7.9 : 7.2) * i) / (n - 1), 0.2 + (i % 2 ? -0.32 : 0.32), 0));
	let prog = 0;
	for (let i = 1; i < n; i++) prog += interpolate(f, [rv[i] - fps * 0.8, rv[i]], [0, 1], clamp);
	const k = Math.round(prog * 12);
	const geo = useMemo(() => {
		if (n < 2 || k < 1) return null;
		const curve = new THREE.CatmullRomCurve3(pos);
		const pts = Array.from({length: k + 1}, (_, j) => curve.getPoint(Math.min(1, j / (12 * (n - 1)))));
		return tube(pts, 0.05);
	}, [k]);
	const w = Math.min(2.9, 10.1 / n - 0.12);
	return (
		<Stage>
			{geo ? <mesh geometry={geo}><meshStandardMaterial color="#aab3e6" emissive="#aab3e6" emissiveIntensity={0.3} /></mesh> : null}
			{items.map((it, i) => {
				const s = f >= rv[i] ? 1 : 0;
				const up = i % 2 === 0;
				return (
					<group key={i}>
						{s ? <mesh position={pos[i]} scale={act === i ? 1.25 : 1}><sphereGeometry args={[0.2, 24, 24]} /><meshStandardMaterial color={PAL[i % PAL.length]} emissive={PAL[i % PAL.length]} emissiveIntensity={act === i ? 1 : 0.3} /></mesh> : null}
						<Card x={pos[i].x} y={pos[i].y + (up ? 1.1 : -1.1)} w={w} h={1.35} title={it.t} sub={it.s} color={PAL[i % PAL.length]} t0={rv[i]} active={act === i} maxFs={56} />
					</group>
				);
			})}
		</Stage>
	);
};

const Dialogue: React.FC = () => {
	const {seg} = useSeg();
	const {f} = useT();
	const p = seg.props;
	const items: Item[] = p.items ?? [];
	const rv = useReveals(items);
	const act = activeIndex(rv, f);
	const n = items.length, h = Math.min(0.85, 4.2 / n - 0.15);
	const speaking = act >= 0 ? items[act].who : null;
	return (
		<Stage floor>
			<Figure x={-4.7} color={p.a.color} mood={p.a.mood ?? 'calm'} turn={0.5} seed={1} scale={speaking === 'a' ? 1.06 : 1} />
			<Figure x={4.7} color={p.b.color} mood={p.b.mood ?? 'calm'} turn={-0.5} seed={3} scale={speaking === 'b' ? 1.06 : 1} />
			{items.map((it, i) => (
				<Card key={i} x={it.who === 'a' ? -1.0 : 1.0} y={2.2 - h / 2 - i * (h + 0.15)} z={0.3} w={5.3} h={h} title={it.t} color={it.who === 'a' ? p.a.color : p.b.color} t0={rv[i]} active={act === i} align={it.who === 'a' ? 'left' : 'right'} maxFs={50} />
			))}
		</Stage>
	);
};

const Breath: React.FC = () => {
	const {seg} = useSeg();
	const {f, t} = useT();
	const items: Item[] = seg.props.items ?? [];
	const rv = useReveals(items);
	const act = activeIndex(rv, f);
	const cyc = (t % 10) / 10;
	const b = cyc < 0.4 ? cyc / 0.4 : 1 - (cyc - 0.4) / 0.6;
	const e = b * b * (3 - 2 * b);
	return (
		<Stage>
			<mesh position={[0, 0.45, 0]} scale={0.8 + e * 0.42}><sphereGeometry args={[1.1, 48, 48]} /><meshStandardMaterial color="#2bb3a3" emissive="#2bb3a3" emissiveIntensity={0.25 + e * 0.4} roughness={0.3} transparent opacity={0.9} /></mesh>
			{[1.9, 2.4].map((r, i) => <mesh key={i} position={[0, 0.45, -0.3]} scale={0.72 + e * 0.3}><torusGeometry args={[r, 0.02, 8, 90]} /><meshBasicMaterial color="#aab3e6" transparent opacity={0.4 - i * 0.15} /></mesh>)}
			<Text3 x={0} y={0.45} z={1.8} w={2.4} h={0.4} title={cyc < 0.4 ? 'breathe in' : 'breathe out'} weight={600} />
			{act >= 0 ? <Card key={act} x={0} y={-1.6} z={0.4} w={8} h={0.85} title={items[act].t} sub={items[act].s} color={PAL[act % PAL.length]} t0={rv[act]} active /> : null}
		</Stage>
	);
};

export const SCENES: Record<string, React.FC> = {
	title: Title, people: People, list: List, acronym: Acronym, curve: Curve, balance: Balance, venn: Venn,
	brain: Brain, pillars: Pillars, bars: Bars, path: Path, dialogue: Dialogue, breath: Breath, toon: Toon, icons: Icons,
};
