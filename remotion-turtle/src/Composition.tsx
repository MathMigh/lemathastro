import React from "react";
import {
	AbsoluteFill,
	Easing,
	interpolate,
	useCurrentFrame,
	useVideoConfig,
} from "remotion";

const bubbleConfig = [
	{left: 140, size: 18, delay: 0, duration: 4.8},
	{left: 260, size: 10, delay: 0.9, duration: 3.9},
	{left: 520, size: 24, delay: 1.7, duration: 5.3},
	{left: 730, size: 13, delay: 0.4, duration: 4.4},
	{left: 940, size: 28, delay: 2.1, duration: 5.1},
	{left: 1110, size: 15, delay: 1.2, duration: 4.2},
] as const;

const lightConfig = [
	{left: 70, top: -60, width: 220, rotate: -10, opacity: 0.2},
	{left: 420, top: -30, width: 180, rotate: -4, opacity: 0.16},
	{left: 830, top: -70, width: 260, rotate: 6, opacity: 0.22},
	{left: 1090, top: -40, width: 170, rotate: 12, opacity: 0.18},
] as const;

const turtlePalette = {
	shellBase: "#4f7b45",
	shellDark: "#31553b",
	shellLight: "#88b66a",
	skin: "#90bb74",
	skinShadow: "#5b8e56",
	skinLight: "#d9f2b0",
};

const Seaweed: React.FC<{left: number; height: number; hue: number}> = ({
	left,
	height,
	hue,
}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const sway = Math.sin((frame / fps) * 1.6 + left / 100) * 10;

	return (
		<div
			style={{
				position: "absolute",
				left,
				bottom: 36,
				width: 28,
				height,
				transform: `rotate(${sway}deg)`,
				transformOrigin: "bottom center",
				borderRadius: "70% 70% 20% 20%",
				background: `linear-gradient(180deg, hsl(${hue}, 45%, 42%), hsl(${hue - 10}, 55%, 24%))`,
				boxShadow: "0 10px 20px rgba(0,0,0,0.18)",
			}}
		/>
	);
};

const Bubble: React.FC<{
	left: number;
	size: number;
	delay: number;
	duration: number;
}> = ({left, size, delay, duration}) => {
	const frame = useCurrentFrame();
	const {fps, height} = useVideoConfig();
	const total = duration * fps;
	const looped = (frame + delay * fps) % total;
	const progress = interpolate(looped, [0, total], [0, 1], {
		extrapolateLeft: "clamp",
		extrapolateRight: "clamp",
	});
	const bottom = interpolate(progress, [0, 1], [-40, height + 80]);
	const drift = Math.sin(progress * Math.PI * 2) * 18;
	const opacity = interpolate(progress, [0, 0.12, 0.84, 1], [0, 0.75, 0.55, 0], {
		extrapolateLeft: "clamp",
		extrapolateRight: "clamp",
	});
	const scale = interpolate(progress, [0, 1], [0.7, 1.15], {
		extrapolateLeft: "clamp",
		extrapolateRight: "clamp",
	});

	return (
		<div
			style={{
				position: "absolute",
				left: left + drift,
				bottom,
				width: size,
				height: size,
				borderRadius: "50%",
				opacity,
				transform: `scale(${scale})`,
				border: "2px solid rgba(222, 247, 255, 0.65)",
				background:
					"radial-gradient(circle at 30% 30%, rgba(255,255,255,0.92), rgba(255,255,255,0.08) 50%, rgba(255,255,255,0) 68%)",
				boxShadow: "0 0 20px rgba(150, 224, 255, 0.24)",
			}}
		/>
	);
};

const Turtle: React.FC = () => {
	const frame = useCurrentFrame();
	const {fps, width, height, durationInFrames} = useVideoConfig();

	const enterX = interpolate(
		frame,
		[0, 4 * fps],
		[-300, width * 0.66],
		{
			easing: Easing.bezier(0.22, 1, 0.36, 1),
			extrapolateLeft: "clamp",
			extrapolateRight: "clamp",
		},
	);
	const exitOffset = interpolate(frame, [7 * fps, durationInFrames], [0, 450], {
		easing: Easing.in(Easing.cubic),
		extrapolateLeft: "clamp",
		extrapolateRight: "clamp",
	});
	const travel = enterX + exitOffset;

	const driftY = height * 0.54 + Math.sin((frame / fps) * 1.8) * 22;
	const tilt = Math.sin((frame / fps) * 1.8) * 4;
	const frontFlipper = Math.sin((frame / fps) * 6) * 26;
	const rearFlipper = Math.sin((frame / fps) * 6 + 1.2) * 18;
	const headNod = Math.sin((frame / fps) * 2.1) * 4;

	return (
		<div
			style={{
				position: "absolute",
				left: travel,
				top: driftY,
				width: 520,
				height: 340,
				transform: `translate(-50%, -50%) rotate(${tilt}deg)`,
			}}
		>
			<div
				style={{
					position: "absolute",
					left: 120,
					top: 235,
					width: 220,
					height: 36,
					borderRadius: "50%",
					background: "rgba(3, 17, 31, 0.18)",
					filter: "blur(12px)",
				}}
			/>
			<svg viewBox="0 0 520 340" style={{width: "100%", height: "100%", overflow: "visible"}}>
				<defs>
					<radialGradient id="shellGradient" cx="40%" cy="35%" r="75%">
						<stop offset="0%" stopColor={turtlePalette.shellLight} />
						<stop offset="58%" stopColor={turtlePalette.shellBase} />
						<stop offset="100%" stopColor={turtlePalette.shellDark} />
					</radialGradient>
					<linearGradient id="skinGradient" x1="0%" x2="100%">
						<stop offset="0%" stopColor={turtlePalette.skinLight} />
						<stop offset="55%" stopColor={turtlePalette.skin} />
						<stop offset="100%" stopColor={turtlePalette.skinShadow} />
					</linearGradient>
				</defs>

				<g transform={`translate(0 ${headNod})`}>
					<ellipse cx="400" cy="157" rx="58" ry="45" fill="url(#skinGradient)" />
					<ellipse cx="428" cy="163" rx="18" ry="14" fill={turtlePalette.skinLight} opacity={0.65} />
					<circle cx="429" cy="149" r="9" fill="#162229" />
					<circle cx="432" cy="146" r="2.4" fill="#ffffff" />
					<path
						d="M 446 167 C 455 173 456 182 446 186"
						fill="none"
						stroke="#415b3d"
						strokeWidth="4"
						strokeLinecap="round"
					/>
				</g>

				<g transform={`rotate(${rearFlipper} 176 244)`}>
					<path
						d="M 190 206 C 123 217 102 265 147 292 C 186 315 221 274 220 235 C 219 224 210 212 190 206 Z"
						fill="url(#skinGradient)"
					/>
					<path
						d="M 171 221 C 143 229 135 255 150 275"
						fill="none"
						stroke={turtlePalette.skinShadow}
						strokeWidth="6"
						strokeLinecap="round"
						opacity={0.55}
					/>
				</g>
				<g transform={`rotate(${-rearFlipper * 0.65} 320 242)`}>
					<path
						d="M 305 214 C 369 238 388 286 347 309 C 312 328 273 295 271 255 C 271 240 284 222 305 214 Z"
						fill="url(#skinGradient)"
						opacity={0.96}
					/>
					<path
						d="M 324 234 C 351 248 355 275 338 293"
						fill="none"
						stroke={turtlePalette.skinShadow}
						strokeWidth="6"
						strokeLinecap="round"
						opacity={0.5}
					/>
				</g>

				<g transform={`rotate(${-frontFlipper} 170 88)`}>
					<path
						d="M 184 112 C 103 66 78 13 129 7 C 176 1 227 36 226 83 C 224 102 207 112 184 112 Z"
						fill="url(#skinGradient)"
					/>
					<path
						d="M 179 92 C 148 68 129 43 129 17"
						fill="none"
						stroke={turtlePalette.skinShadow}
						strokeWidth="6"
						strokeLinecap="round"
						opacity={0.5}
					/>
				</g>
				<g transform={`rotate(${frontFlipper * 0.75} 326 96)`}>
					<path
						d="M 303 89 C 365 43 411 50 425 87 C 439 123 409 163 366 157 C 343 154 319 131 303 89 Z"
						fill="url(#skinGradient)"
						opacity={0.98}
					/>
					<path
						d="M 332 95 C 366 87 390 103 404 128"
						fill="none"
						stroke={turtlePalette.skinShadow}
						strokeWidth="6"
						strokeLinecap="round"
						opacity={0.45}
					/>
				</g>

				<path
					d="M 87 171 C 63 176 52 189 45 207 C 64 205 76 207 91 220 C 98 202 100 187 87 171 Z"
					fill={turtlePalette.skinShadow}
				/>

				<ellipse cx="252" cy="166" rx="150" ry="108" fill="url(#shellGradient)" />
				<ellipse
					cx="251"
					cy="153"
					rx="93"
					ry="61"
					fill="#b1d091"
					opacity={0.28}
				/>
				<path
					d="M 160 120 C 192 95 235 87 282 95 C 323 102 351 125 364 162 C 347 211 307 239 252 241 C 200 242 159 214 138 172 C 139 152 147 134 160 120 Z"
					fill="none"
					stroke="#294736"
					strokeWidth="10"
					strokeLinejoin="round"
					opacity={0.55}
				/>
				<path
					d="M 175 131 C 196 120 221 117 243 126 C 221 149 217 177 230 208 C 201 209 174 194 155 169 C 157 153 163 140 175 131 Z"
					fill="#6f9951"
					opacity={0.75}
				/>
				<path
					d="M 252 123 C 280 121 307 132 325 157 C 314 191 289 214 256 222 C 234 189 234 155 252 123 Z"
					fill="#3b6340"
					opacity={0.74}
				/>
				<path
					d="M 327 165 C 341 143 363 133 389 131 C 393 158 388 183 370 204 C 346 212 324 208 304 194 C 317 188 325 179 327 165 Z"
					fill="#769f58"
					opacity={0.76}
				/>
				<path
					d="M 205 221 C 235 233 268 233 298 223"
					fill="none"
					stroke="#1d342d"
					strokeWidth="8"
					strokeLinecap="round"
					opacity={0.48}
				/>
			</svg>
		</div>
	);
};

export const TurtleComposition: React.FC = () => {
	const frame = useCurrentFrame();
	const {fps, height, durationInFrames} = useVideoConfig();
	const vignetteOpacity = interpolate(
		frame,
		[0, durationInFrames * 0.2, durationInFrames],
		[0.2, 0.34, 0.44],
		{
			extrapolateLeft: "clamp",
			extrapolateRight: "clamp",
		},
	);

	return (
		<AbsoluteFill
			style={{
				background:
					"linear-gradient(180deg, #9ceeff 0%, #4dbfdd 18%, #1177ad 58%, #07396a 100%)",
				fontFamily: "Arial, sans-serif",
				overflow: "hidden",
			}}
		>
			<div
				style={{
					position: "absolute",
					inset: 0,
					background:
						"radial-gradient(circle at 50% -10%, rgba(255,255,255,0.88), rgba(255,255,255,0.08) 35%, rgba(255,255,255,0) 52%)",
				}}
			/>

			{lightConfig.map((light, index) => {
				const shift = Math.sin((frame / fps) * 1.2 + index) * 45;
				return (
					<div
						key={light.left}
						style={{
							position: "absolute",
							left: light.left + shift,
							top: light.top,
							width: light.width,
							height: height * 0.9,
							transform: `rotate(${light.rotate}deg)`,
							transformOrigin: "top center",
							background:
								"linear-gradient(180deg, rgba(255,255,255,0.34), rgba(255,255,255,0.06) 55%, rgba(255,255,255,0))",
							clipPath: "polygon(38% 0%, 62% 0%, 100% 100%, 0% 100%)",
							opacity: light.opacity,
							filter: "blur(2px)",
						}}
					/>
				);
			})}

			{Array.from({length: 16}).map((_, index) => {
				const lineWidth = 320 + (index % 4) * 60;
				const y = 70 + index * 38 + Math.sin((frame / fps) * 2 + index) * 12;
				const x = -80 + (index % 5) * 280 + Math.sin((frame / fps) * 1.3 + index) * 20;
				return (
					<div
						key={index}
						style={{
							position: "absolute",
							left: x,
							top: y,
							width: lineWidth,
							height: 8,
							borderRadius: 999,
							background:
								"linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.2), rgba(255,255,255,0))",
							transform: `rotate(${-10 + (index % 3) * 6}deg)`,
							opacity: 0.35,
							filter: "blur(1px)",
						}}
					/>
				);
			})}

			<div
				style={{
					position: "absolute",
					left: 0,
					right: 0,
					bottom: 0,
					height: 190,
					background:
						"linear-gradient(180deg, rgba(8, 58, 91, 0) 0%, rgba(7, 42, 74, 0.78) 10%, #184f4b 58%, #133930 100%)",
				}}
			/>

			<div
				style={{
					position: "absolute",
					left: -40,
					right: -40,
					bottom: -18,
					height: 120,
					borderRadius: "50% 50% 0 0",
					background:
						"radial-gradient(circle at 50% 0%, #3f8f61 0%, #24563f 44%, #143226 100%)",
				}}
			/>

			{[90, 150, 250, 325, 415, 510, 620, 710, 810, 910, 1010, 1120, 1205].map(
				(left, index) => (
					<Seaweed
						key={left}
						left={left}
						height={70 + (index % 4) * 28}
						hue={128 + (index % 3) * 10}
					/>
				),
			)}

			{bubbleConfig.map((bubble) => (
				<Bubble key={`${bubble.left}-${bubble.size}`} {...bubble} />
			))}

			<Turtle />

			<div
				style={{
					position: "absolute",
					left: 72,
					top: 58,
					color: "#effdff",
					textTransform: "uppercase",
					letterSpacing: 10,
					fontSize: 22,
					fontWeight: 600,
					opacity: interpolate(frame, [0, 24, 80], [0, 0.9, 0.88], {
						easing: Easing.bezier(0.16, 1, 0.3, 1),
						extrapolateLeft: "clamp",
						extrapolateRight: "clamp",
					}),
				}}
			>
				Remotion
			</div>

			<div
				style={{
					position: "absolute",
					left: 66,
					top: 92,
					color: "#ffffff",
					fontSize: 84,
					fontWeight: 800,
					lineHeight: 0.96,
					maxWidth: 550,
					textShadow: "0 12px 36px rgba(0, 33, 54, 0.28)",
					transform: `translateY(${interpolate(frame, [0, 32], [28, 0], {
						easing: Easing.bezier(0.16, 1, 0.3, 1),
						extrapolateLeft: "clamp",
						extrapolateRight: "clamp",
					})}px)`,
					opacity: interpolate(frame, [0, 28], [0, 1], {
						easing: Easing.bezier(0.16, 1, 0.3, 1),
						extrapolateLeft: "clamp",
						extrapolateRight: "clamp",
					}),
				}}
			>
				Tartaruga no oceano
			</div>

			<div
				style={{
					position: "absolute",
					left: 72,
					top: 280,
					maxWidth: 460,
					color: "rgba(238, 250, 255, 0.92)",
					fontSize: 28,
					lineHeight: 1.35,
					transform: `translateY(${interpolate(frame, [10, 42], [26, 0], {
						easing: Easing.bezier(0.16, 1, 0.3, 1),
						extrapolateLeft: "clamp",
						extrapolateRight: "clamp",
					})}px)`,
					opacity: interpolate(frame, [10, 42], [0, 1], {
						easing: Easing.bezier(0.16, 1, 0.3, 1),
						extrapolateLeft: "clamp",
						extrapolateRight: "clamp",
					}),
				}}
			>
				Uma cena original em Remotion com luz subaquatica, bolhas e movimento continuo.
			</div>

			<div
				style={{
					position: "absolute",
					inset: 0,
					background: `radial-gradient(circle at center, rgba(0,0,0,0) 42%, rgba(0,20,37,${vignetteOpacity}) 100%)`,
				}}
			/>
		</AbsoluteFill>
	);
};
