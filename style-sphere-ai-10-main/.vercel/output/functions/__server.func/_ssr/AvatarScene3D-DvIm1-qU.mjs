import { i as __toESM } from "../_runtime.mjs";
import { a as useGLTF, d as useThree, i as OrbitControls, l as Canvas, m as require_react, n as Environment, o as useProgress, p as require_jsx_runtime, r as useAnimations, s as Html, t as Lightformer, u as useFrame } from "../_libs/@react-three/drei+[...].mjs";
import { Mt as Vector3, Q as MeshStandardMaterial, Y as Mesh, Z as MeshPhysicalMaterial, kt as TextureLoader, l as Box3, m as Color, yt as SRGBColorSpace } from "../_libs/monogrid__gainmap-js+three.mjs";
// node_modules/.nitro/vite/services/ssr/assets/AvatarScene3D-DvIm1-qU.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var DEFAULT_AVATAR_URL = "/models/nivirobe-avatar.glb";
var SKIN_TONE_HEX = {
	Fair: "#f3d5c3",
	Light: "#e8c0a6",
	Medium: "#d49f7d",
	Olive: "#bf8f69",
	Tan: "#a5704c",
	Deep: "#6e442c"
};
var HAIR_COLOR_HEX = {
	Black: "#1e1b1d",
	"Dark brown": "#382721",
	Brown: "#5b3e2e",
	Auburn: "#7b3928",
	Blonde: "#cfb07a",
	Grey: "#9c9ea4"
};
var CAMERA_PRESETS = {
	full: {
		pos: [
			0,
			.25,
			4.8
		],
		target: [
			0,
			.02,
			0
		]
	},
	upper: {
		pos: [
			0,
			.55,
			2.75
		],
		target: [
			0,
			.42,
			0
		]
	},
	face: {
		pos: [
			0,
			1.05,
			1.85
		],
		target: [
			0,
			.98,
			0
		]
	}
};
function Loader() {
	const { progress } = useProgress();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Html, {
		center: true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "whitespace-nowrap text-xs font-medium text-muted-foreground",
			children: [
				"Preparing 3D twin · ",
				Math.round(progress),
				"%"
			]
		})
	});
}
function resolveSkinColor(profile) {
	if (profile?.avatar_skin_hex && /^#[0-9a-f]{6}$/i.test(profile.avatar_skin_hex)) return profile.avatar_skin_hex;
	if (profile?.skin_tone && profile.skin_tone in SKIN_TONE_HEX) return SKIN_TONE_HEX[profile.skin_tone];
	return "#d49f7d";
}
function resolveHairColor(profile) {
	if (profile?.hair_color && profile.hair_color in HAIR_COLOR_HEX) return HAIR_COLOR_HEX[profile.hair_color];
	return null;
}
function useGarmentTexture(url) {
	const [texture, setTexture] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (!url) {
			setTexture(null);
			return;
		}
		let cancelled = false;
		const loader = new TextureLoader();
		loader.setCrossOrigin("anonymous");
		loader.load(url, (loaded) => {
			if (cancelled) {
				loaded.dispose();
				return;
			}
			loaded.colorSpace = SRGBColorSpace;
			loaded.needsUpdate = true;
			setTexture(loaded);
		}, void 0, () => {
			if (!cancelled) setTexture(null);
		});
		return () => {
			cancelled = true;
		};
	}, [url]);
	(0, import_react.useEffect)(() => {
		return () => {
			texture?.dispose();
		};
	}, [texture]);
	return texture;
}
function GarmentDrape({ slot, spec, widthScale }) {
	const texture = useGarmentTexture(spec.imageUrl);
	const hasTexture = Boolean(texture);
	if (slot === "top" || slot === "outer") {
		const isOuter = slot === "outer";
		const radius = (isOuter ? .31 : .275) * widthScale;
		const height = isOuter ? .86 : .78;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("group", {
			position: [
				0,
				isOuter ? 1.67 : 1.69,
				.02
			],
			children: hasTexture && texture ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("mesh", {
				position: [
					0,
					0,
					.015
				],
				castShadow: true,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("cylinderGeometry", { args: [
					radius,
					radius * .92,
					height,
					32,
					1,
					true,
					-Math.PI * .44,
					Math.PI * .88
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("meshPhysicalMaterial", {
					map: texture,
					transparent: true,
					alphaTest: .08,
					roughness: .78,
					clearcoat: .04,
					side: 2,
					depthWrite: false
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("mesh", {
				position: [
					0,
					0,
					-.015
				],
				rotation: [
					0,
					Math.PI,
					0
				],
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("cylinderGeometry", { args: [
					radius * .99,
					radius * .91,
					height,
					24,
					1,
					true,
					-Math.PI * .42,
					Math.PI * .84
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("meshPhysicalMaterial", {
					color: spec.color,
					roughness: .82,
					transparent: true,
					opacity: isOuter ? .88 : .78,
					side: 2,
					depthWrite: false
				})]
			})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("mesh", {
				scale: [
					widthScale * (isOuter ? .47 : .43),
					isOuter ? .56 : .52,
					isOuter ? .29 : .26
				],
				castShadow: true,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("capsuleGeometry", { args: [
					.38,
					.68,
					8,
					20
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("meshPhysicalMaterial", {
					color: spec.color,
					roughness: .74,
					clearcoat: .05,
					transparent: true,
					opacity: .84
				})]
			})
		});
	}
	if (slot === "bottom") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("group", {
		position: [
			0,
			.96,
			.02
		],
		children: hasTexture && texture ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("mesh", {
			castShadow: true,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("cylinderGeometry", { args: [
				.255 * widthScale,
				.23 * widthScale,
				.92,
				32,
				1,
				true,
				-Math.PI * .45,
				Math.PI * .9
			] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("meshPhysicalMaterial", {
				map: texture,
				transparent: true,
				alphaTest: .08,
				roughness: .8,
				side: 2,
				depthWrite: false
			})]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("group", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("mesh", {
			position: [
				-.12 * widthScale,
				0,
				0
			],
			castShadow: true,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("cylinderGeometry", { args: [
				.105 * widthScale,
				.085 * widthScale,
				.9,
				16
			] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("meshPhysicalMaterial", {
				color: spec.color,
				roughness: .82,
				transparent: true,
				opacity: .86
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("mesh", {
			position: [
				.12 * widthScale,
				0,
				0
			],
			castShadow: true,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("cylinderGeometry", { args: [
				.105 * widthScale,
				.085 * widthScale,
				.9,
				16
			] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("meshPhysicalMaterial", {
				color: spec.color,
				roughness: .82,
				transparent: true,
				opacity: .86
			})]
		})] })
	});
	if (slot === "shoes") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("group", {
		position: [
			0,
			.08,
			.06
		],
		children: [-.14 * widthScale, .14 * widthScale].map((x) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("mesh", {
			position: [
				x,
				0,
				0
			],
			castShadow: true,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("boxGeometry", { args: [
				.13,
				.1,
				.26
			] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("meshPhysicalMaterial", {
				color: hasTexture ? "#ffffff" : spec.color,
				map: texture ?? null,
				transparent: hasTexture,
				alphaTest: .08,
				roughness: .65
			})]
		}, x))
	});
	if (slot === "accessory") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("mesh", {
		position: [
			.28 * widthScale,
			1.48,
			.16
		],
		castShadow: true,
		children: hasTexture && texture ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("planeGeometry", { args: [.32, .32] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("meshPhysicalMaterial", {
			map: texture,
			transparent: true,
			alphaTest: .08,
			side: 2,
			depthWrite: false
		})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("torusGeometry", { args: [
			.09,
			.025,
			12,
			24
		] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("meshPhysicalMaterial", {
			color: spec.color,
			roughness: .35,
			metalness: .45
		})] })
	});
	return null;
}
function KeenFaceHead({ url, widthScale }) {
	const { scene } = useGLTF(url);
	const headFit = (0, import_react.useMemo)(() => {
		const clone = scene.clone(true);
		const box = new Box3().setFromObject(clone);
		const center = box.getCenter(new Vector3());
		const scale = .34 / (box.getSize(new Vector3()).y || 1);
		return {
			clone,
			scale,
			position: [
				-center.x * scale,
				-center.y * scale,
				-center.z * scale
			]
		};
	}, [scene]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("group", {
		position: [
			0,
			2.45,
			.02
		],
		scale: [
			widthScale,
			1,
			widthScale
		],
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("primitive", {
			object: headFit.clone,
			scale: headFit.scale,
			position: headFit.position
		})
	});
}
function FashionAvatar({ profile, garments, avatarUrl, headUrl, autoRotate, avatarStyle }) {
	const group = (0, import_react.useRef)(null);
	const { scene, animations } = useGLTF(avatarUrl);
	const { actions } = useAnimations(animations, scene);
	const originalMaterialsRef = (0, import_react.useRef)(/* @__PURE__ */ new Map());
	const heightScale = profile?.height_cm ? Math.min(1.1, Math.max(.9, profile.height_cm / 172)) : 1;
	const chestRatio = profile?.chest_cm ? profile.chest_cm / 92 : 1;
	const shoulderRatio = profile?.shoulder_cm ? profile.shoulder_cm / 44 : 1;
	const hipsRatio = profile?.hips_cm ? profile.hips_cm / 96 : 1;
	const widthScale = Math.min(1.15, Math.max(.88, (chestRatio + shoulderRatio + hipsRatio) / 3));
	const fit = (0, import_react.useMemo)(() => {
		scene.updateMatrixWorld(true);
		const box = new Box3().setFromObject(scene);
		const center = box.getCenter(new Vector3());
		const size = box.getSize(new Vector3());
		const scaleY = 2.85 * heightScale / (size.y || 1);
		const scaleXZ = scaleY * widthScale;
		scene.traverse((object) => {
			if (object instanceof Mesh) {
				object.castShadow = true;
				object.receiveShadow = true;
				if (!originalMaterialsRef.current.has(object)) originalMaterialsRef.current.set(object, object.material);
			}
		});
		return {
			scale: [
				scaleXZ,
				scaleY,
				scaleXZ
			],
			position: [
				-center.x * scaleXZ,
				-box.min.y * scaleY,
				-center.z * scaleXZ
			]
		};
	}, [
		scene,
		heightScale,
		widthScale
	]);
	(0, import_react.useEffect)(() => {
		const headBone = scene.getObjectByName("mixamorig:Head") ?? scene.getObjectByName("mixamorigHead") ?? scene.getObjectByName("Head");
		if (headBone) {
			if (headUrl) headBone.scale.setScalar(1e-4);
			else headBone.scale.set(1, 1, 1);
		}
		return () => {
			if (headBone) headBone.scale.set(1, 1, 1);
		};
	}, [scene, headUrl]);
	(0, import_react.useEffect)(() => {
		const skinColor = new Color(resolveSkinColor(profile));
		const hairHex = resolveHairColor(profile);
		const hairColor = hairHex ? new Color(hairHex) : null;
		const createdMaterials = [];
		scene.traverse((object) => {
			if (!(object instanceof Mesh)) return;
			const orig = originalMaterialsRef.current.get(object);
			if (!orig) return;
			if (avatarStyle !== "stylized") {
				object.material = orig;
				return;
			}
			const meshName = `${object.name} ${Array.isArray(orig) ? "" : orig.name}`.toLowerCase();
			const isEye = meshName.includes("eye") || meshName.includes("cornea") || meshName.includes("iris");
			const isHair = meshName.includes("hair") || meshName.includes("brow") || meshName.includes("lash");
			const isSkin = meshName.includes("skin") || meshName.includes("head") || meshName.includes("face") || meshName.includes("body") || meshName.includes("hand") || meshName.includes("arm");
			const baseMat = Array.isArray(orig) ? orig[0] : orig;
			if (!baseMat) return;
			if (isEye) {
				const eyeMat = new MeshPhysicalMaterial({
					color: baseMat instanceof MeshStandardMaterial ? baseMat.color : "#ffffff",
					map: baseMat instanceof MeshStandardMaterial ? baseMat.map : null,
					roughness: .08,
					clearcoat: 1,
					clearcoatRoughness: .05
				});
				createdMaterials.push(eyeMat);
				object.material = eyeMat;
				return;
			}
			if (isHair) {
				const hairMat = new MeshPhysicalMaterial({
					color: hairColor ?? (baseMat instanceof MeshStandardMaterial ? baseMat.color : "#2a201d"),
					map: baseMat instanceof MeshStandardMaterial ? baseMat.map : null,
					roughness: .56,
					sheen: .35,
					sheenRoughness: .5,
					sheenColor: new Color("#f3e8ff")
				});
				createdMaterials.push(hairMat);
				object.material = hairMat;
				return;
			}
			const std = baseMat instanceof MeshStandardMaterial ? baseMat : null;
			const tintedColor = std?.map ? std.color.clone().lerp(skinColor, .32) : isSkin ? skinColor : std?.color.clone().lerp(skinColor, .18) ?? skinColor;
			const stylizedMat = new MeshPhysicalMaterial({
				color: tintedColor,
				map: std?.map ?? null,
				normalMap: std?.normalMap ?? null,
				roughness: .44,
				metalness: 0,
				sheen: .48,
				sheenRoughness: .52,
				sheenColor: skinColor.clone().lerp(new Color("#ffd9c8"), .45),
				clearcoat: .06,
				clearcoatRoughness: .45
			});
			createdMaterials.push(stylizedMat);
			object.material = stylizedMat;
		});
		return () => {
			createdMaterials.forEach((m) => m.dispose());
		};
	}, [
		scene,
		avatarStyle,
		profile
	]);
	(0, import_react.useEffect)(() => {
		const action = actions.SambaDance ?? Object.values(actions)[0];
		if (!action) return;
		action.reset().fadeIn(.4).play();
		action.timeScale = .18;
		return () => {
			action.fadeOut(.2);
		};
	}, [actions]);
	useFrame((_, rawDelta) => {
		if (!autoRotate) return;
		const delta = Math.min(rawDelta, .05);
		if (group.current) group.current.rotation.y += delta * .12;
	});
	const activeSlots = [
		"bottom",
		"top",
		"outer",
		"shoes",
		"accessory"
	].filter((slot) => Boolean(garments[slot]));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("group", {
		ref: group,
		position: [
			0,
			-1.42,
			0
		],
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("primitive", {
				object: scene,
				scale: fit.scale,
				position: fit.position
			}),
			headUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
				fallback: null,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeenFaceHead, {
					url: headUrl,
					widthScale
				})
			}),
			activeSlots.map((slot) => {
				const spec = garments[slot];
				if (!spec) return null;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GarmentDrape, {
					slot,
					spec,
					widthScale
				}, slot);
			})
		]
	});
}
function CameraRig({ preset, controlsRef }) {
	const { camera } = useThree();
	(0, import_react.useEffect)(() => {
		const config = CAMERA_PRESETS[preset];
		camera.position.set(...config.pos);
		if (controlsRef.current) {
			controlsRef.current.target.set(...config.target);
			controlsRef.current.update();
		}
	}, [
		preset,
		camera,
		controlsRef
	]);
	return null;
}
function AvatarScene3D({ profile, garments, avatarUrl = DEFAULT_AVATAR_URL, headUrl = null, cameraPreset = "full", autoRotate = true, avatarStyle = "realistic" }) {
	const controlsRef = (0, import_react.useRef)(null);
	const isStylized = avatarStyle === "stylized";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Canvas, {
		shadows: true,
		dpr: [1, 1.5],
		camera: {
			position: CAMERA_PRESETS.full.pos,
			fov: 34
		},
		gl: {
			antialias: true,
			alpha: true
		},
		onCreated: ({ gl }) => {
			gl.outputColorSpace = SRGBColorSpace;
			gl.toneMapping = 4;
			gl.toneMappingExposure = isStylized ? 1.09 : 1.04;
		},
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ambientLight", { intensity: isStylized ? 1 : .85 }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("directionalLight", {
				position: [
					3,
					5,
					4
				],
				intensity: isStylized ? 2 : 2.2,
				color: isStylized ? "#fff6ee" : "#ffffff",
				castShadow: true,
				"shadow-mapSize-width": 1024,
				"shadow-mapSize-height": 1024
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("directionalLight", {
				position: [
					-3,
					2,
					2
				],
				intensity: isStylized ? 1.35 : 1.1,
				color: isStylized ? "#f4eaff" : "#ffffff"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Environment, {
				resolution: 128,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lightformer, {
						intensity: isStylized ? 2.8 : 2.5,
						color: isStylized ? "#fff4eb" : "#ffffff",
						position: [
							0,
							4,
							2
						],
						scale: [
							5,
							5,
							1
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lightformer, {
						intensity: isStylized ? 1.8 : 1.4,
						color: isStylized ? "#efe5ff" : "#ffffff",
						position: [
							-4,
							1,
							1
						],
						"rotation-y": Math.PI / 2,
						scale: [
							5,
							2,
							1
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lightformer, {
						intensity: isStylized ? 1.5 : 1.1,
						color: isStylized ? "#ffe6db" : "#ffffff",
						position: [
							4,
							2,
							-1
						],
						"rotation-y": -Math.PI / 2,
						scale: [
							4,
							2,
							1
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("mesh", {
				"rotation-x": -Math.PI / 2,
				position: [
					0,
					-1.42,
					0
				],
				receiveShadow: true,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circleGeometry", { args: [2.1, 64] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("meshStandardMaterial", {
					color: "beige",
					roughness: .86
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
				fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Loader, {}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FashionAvatar, {
					profile,
					garments,
					avatarUrl,
					headUrl,
					autoRotate,
					avatarStyle
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CameraRig, {
				preset: cameraPreset,
				controlsRef
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(OrbitControls, {
				ref: controlsRef,
				makeDefault: true,
				enablePan: false,
				minDistance: 1.4,
				maxDistance: 6.2,
				minPolarAngle: Math.PI / 2.7,
				maxPolarAngle: Math.PI / 1.75,
				target: CAMERA_PRESETS.full.target
			})
		]
	});
}
useGLTF.preload(DEFAULT_AVATAR_URL);
export { AvatarScene3D as default };
