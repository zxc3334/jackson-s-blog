/**
 * 3D 建模对照数据：GPT-6.3 Astra vs Hy4 Flash (FREE)。
 * 题目来自 Blender AI Arena Prompt Set v1.0（CC BY 4.0）；
 * 产物由两个模型通过 Pi Agent 调用 Blender 5.3.1 headless 生成，
 * 并由统一 harness 重新执行脚本、导出 GLB、渲染四视角。
 */

export type ThreeDCheck = { name: string; passed: boolean; detail?: string };

export type ThreeDBuild = {
	modelId: string;
	modelLabel: string;
	slug: string;
	referenceFile: string;
	checks: ThreeDCheck[];
	metrics: {
		dimensions: number[];
		mesh_count: number;
		total_vertices: number;
		total_faces: number;
		material_count: number;
		total_non_manifold_edges: number;
		total_boundary_edges: number;
		blender_version: string;
	};
	screenshots: { hero: string; front: string; side: string; top: string };
	model: string;
	glbBytes: number;
	artifact: { lines: number; bytes: number };
};

export type ThreeDCase = {
	id: string;
	slug: string;
	type: '3d';
	category: string;
	sourcePid: string;
	title: string;
	titleEn: string;
	tags: string[];
	source: string;
	prompt: string;
	focus: string;
	observation: string;
	verdict: string;
	builds: ThreeDBuild[];
};

export const THREE_D_MODELS = [
	{ id: 'astra', label: 'GPT-6.3 Astra', sub: 'magpie · codex/gpt-6.3-astra · high thinking' },
	{ id: 'hy4', label: 'Hy4 Flash (FREE)', sub: 'magpie · workbuddy-ai/hy4flash-free · high thinking' },
] as const;

export const THREE_D_CASES: ThreeDCase[] = [
	{
		"id": "D01",
		"slug": "lowpoly-knight",
		"type": "3d",
		"category": "角色",
		"sourcePid": "P03",
		"title": "低多边形骑士",
		"titleEn": "Low-poly Knight",
		"tags": [
			"3D建模",
			"Blender",
			"Blender AI Arena",
			"角色"
		],
		"source": "Blender AI Arena Prompt Set v1.0",
		"prompt": "A low-poly stylized knight character in idle pose, with helmet, shield on back, T-pose acceptable.",
		"focus": "角色拓扑、对称性与风格化控制；头盔、背盾、武器与 idle/T-pose 手部姿态",
		"observation": "Astra 的骑士有完整头盔面甲、红色羽饰、金色肩甲、背盾与佩剑，部件层次和配色完成度高；Hy4 的骑士结构是 T-pose，有头盔、盾牌与剑，但四肢更简化、缺少面甲与盔甲细节。",
		"verdict": "GPT-6.3 Astra 明显胜出",
		"builds": [
			{
				"modelId": "astra",
				"modelLabel": "GPT-6.3 Astra",
				"slug": "gpt-6.3-astra",
				"referenceFile": "D01-astra.py",
				"checks": [
					{
						"name": "scene.mesh-present",
						"passed": true,
						"detail": "meshes=223 objects=228"
					},
					{
						"name": "scene.materials",
						"passed": true,
						"detail": "materials=18"
					},
					{
						"name": "scene.vertices",
						"passed": true,
						"detail": "vertices=12140 faces=11934"
					}
				],
				"metrics": {
					"dimensions": [
						4.645946,
						2.953506,
						6.968784
					],
					"mesh_count": 223,
					"total_vertices": 12140,
					"total_faces": 11934,
					"material_count": 18,
					"total_non_manifold_edges": 168,
					"total_boundary_edges": 168,
					"blender_version": "5.3.1"
				},
				"screenshots": {
					"hero": "images/3d-bench/D01-astra-hero.jpg",
					"front": "images/3d-bench/D01-astra-front.jpg",
					"side": "images/3d-bench/D01-astra-side.jpg",
					"top": "images/3d-bench/D01-astra-top.jpg"
				},
				"model": "models/3d-bench/D01-astra.glb",
				"glbBytes": 1106336,
				"artifact": {
					"lines": 353,
					"bytes": 23534
				}
			},
			{
				"modelId": "hy4",
				"modelLabel": "Hy4 Flash (FREE)",
				"slug": "hy4flash-free",
				"referenceFile": "D01-hy4.py",
				"checks": [
					{
						"name": "scene.mesh-present",
						"passed": true,
						"detail": "meshes=95 objects=99"
					},
					{
						"name": "scene.materials",
						"passed": true,
						"detail": "materials=11"
					},
					{
						"name": "scene.vertices",
						"passed": true,
						"detail": "vertices=1797 faces=1805"
					}
				],
				"metrics": {
					"dimensions": [
						200.0,
						200.0,
						4.6885
					],
					"mesh_count": 95,
					"total_vertices": 1797,
					"total_faces": 1805,
					"material_count": 11,
					"total_non_manifold_edges": 0,
					"total_boundary_edges": 0,
					"blender_version": "5.3.1"
				},
				"screenshots": {
					"hero": "images/3d-bench/D01-hy4-hero.jpg",
					"front": "images/3d-bench/D01-hy4-front.jpg",
					"side": "images/3d-bench/D01-hy4-side.jpg",
					"top": "images/3d-bench/D01-hy4-top.jpg"
				},
				"model": "models/3d-bench/D01-hy4.glb",
				"glbBytes": 290784,
				"artifact": {
					"lines": 466,
					"bytes": 16914
				}
			}
		]
	},
	{
		"id": "D02",
		"slug": "stone-watchtower",
		"type": "3d",
		"category": "建筑",
		"sourcePid": "P05",
		"title": "石制瞭望塔",
		"titleEn": "Stone Watchtower",
		"tags": [
			"3D建模",
			"Blender",
			"Blender AI Arena",
			"建筑"
		],
		"source": "Blender AI Arena Prompt Set v1.0",
		"prompt": "A small medieval stone watchtower with a wooden door, arrow slits, and a conical roof.",
		"focus": "建筑体量、重复元素（砖石/雉堞）与材质区分；木门、箭孔、锥形屋顶",
		"observation": "Astra 的塔有石砖墙、木质上层、蓝色锥顶、旗帜、木门与地面植被，材质与构图接近 Blender AI Arena 的高分作品；Hy4 的塔有圆塔身、锥顶、木门与箭孔，但缺少上层木构与旗帜，材质细节也更弱。",
		"verdict": "GPT-6.3 Astra 明显胜出",
		"builds": [
			{
				"modelId": "astra",
				"modelLabel": "GPT-6.3 Astra",
				"slug": "gpt-6.3-astra",
				"referenceFile": "D02-astra.py",
				"checks": [
					{
						"name": "scene.mesh-present",
						"passed": true,
						"detail": "meshes=26 objects=31"
					},
					{
						"name": "scene.materials",
						"passed": true,
						"detail": "materials=82"
					},
					{
						"name": "scene.vertices",
						"passed": true,
						"detail": "vertices=192845 faces=156909"
					}
				],
				"metrics": {
					"dimensions": [
						300.0,
						300.0,
						14.233
					],
					"mesh_count": 26,
					"total_vertices": 192845,
					"total_faces": 156909,
					"material_count": 82,
					"total_non_manifold_edges": 58178,
					"total_boundary_edges": 58178,
					"blender_version": "5.3.1"
				},
				"screenshots": {
					"hero": "images/3d-bench/D02-astra-hero.jpg",
					"front": "images/3d-bench/D02-astra-front.jpg",
					"side": "images/3d-bench/D02-astra-side.jpg",
					"top": "images/3d-bench/D02-astra-top.jpg"
				},
				"model": "models/3d-bench/D02-astra.glb",
				"glbBytes": 16025488,
				"artifact": {
					"lines": 474,
					"bytes": 25560
				}
			},
			{
				"modelId": "hy4",
				"modelLabel": "Hy4 Flash (FREE)",
				"slug": "hy4flash-free",
				"referenceFile": "D02-hy4.py",
				"checks": [
					{
						"name": "scene.mesh-present",
						"passed": true,
						"detail": "meshes=46 objects=49"
					},
					{
						"name": "scene.materials",
						"passed": true,
						"detail": "materials=14"
					},
					{
						"name": "scene.vertices",
						"passed": true,
						"detail": "vertices=21737 faces=20306"
					}
				],
				"metrics": {
					"dimensions": [
						26.0,
						26.0,
						10.235085
					],
					"mesh_count": 46,
					"total_vertices": 21737,
					"total_faces": 20306,
					"material_count": 14,
					"total_non_manifold_edges": 212,
					"total_boundary_edges": 168,
					"blender_version": "5.3.1"
				},
				"screenshots": {
					"hero": "images/3d-bench/D02-hy4-hero.jpg",
					"front": "images/3d-bench/D02-hy4-front.jpg",
					"side": "images/3d-bench/D02-hy4-side.jpg",
					"top": "images/3d-bench/D02-hy4-top.jpg"
				},
				"model": "models/3d-bench/D02-hy4.glb",
				"glbBytes": 2249676,
				"artifact": {
					"lines": 679,
					"bytes": 26566
				}
			}
		]
	},
	{
		"id": "D03",
		"slug": "pickup-truck",
		"type": "3d",
		"category": "载具",
		"sourcePid": "P07",
		"title": "低多边形皮卡",
		"titleEn": "Pickup Truck",
		"tags": [
			"3D建模",
			"Blender",
			"Blender AI Arena",
			"载具"
		],
		"source": "Blender AI Arena Prompt Set v1.0",
		"prompt": "A low-poly pickup truck with visible wheels, cabin, and cargo bed, game-asset style.",
		"focus": "车辆比例、车轮位置与部件分离；可见车轮、驾驶舱、货斗、game-asset 风格",
		"observation": "Astra 的皮卡有橘色车漆、奶油色车顶、双色腰线、完整货斗与轮胎轮毂细节；Hy4 的皮卡比例正确并有货斗与四轮，但部件更方整、缺少腰线/轮毂/灯具细节。",
		"verdict": "GPT-6.3 Astra 胜出",
		"builds": [
			{
				"modelId": "astra",
				"modelLabel": "GPT-6.3 Astra",
				"slug": "gpt-6.3-astra",
				"referenceFile": "D03-astra.py",
				"checks": [
					{
						"name": "scene.mesh-present",
						"passed": true,
						"detail": "meshes=13 objects=18"
					},
					{
						"name": "scene.materials",
						"passed": true,
						"detail": "materials=22"
					},
					{
						"name": "scene.vertices",
						"passed": true,
						"detail": "vertices=9784 faces=7621"
					}
				],
				"metrics": {
					"dimensions": [
						200.0,
						200.0,
						2.441
					],
					"mesh_count": 13,
					"total_vertices": 9784,
					"total_faces": 7621,
					"material_count": 22,
					"total_non_manifold_edges": 4,
					"total_boundary_edges": 4,
					"blender_version": "5.3.1"
				},
				"screenshots": {
					"hero": "images/3d-bench/D03-astra-hero.jpg",
					"front": "images/3d-bench/D03-astra-front.jpg",
					"side": "images/3d-bench/D03-astra-side.jpg",
					"top": "images/3d-bench/D03-astra-top.jpg"
				},
				"model": "models/3d-bench/D03-astra.glb",
				"glbBytes": 906144,
				"artifact": {
					"lines": 438,
					"bytes": 22704
				}
			},
			{
				"modelId": "hy4",
				"modelLabel": "Hy4 Flash (FREE)",
				"slug": "hy4flash-free",
				"referenceFile": "D03-hy4.py",
				"checks": [
					{
						"name": "scene.mesh-present",
						"passed": true,
						"detail": "meshes=199 objects=203"
					},
					{
						"name": "scene.materials",
						"passed": true,
						"detail": "materials=12"
					},
					{
						"name": "scene.vertices",
						"passed": true,
						"detail": "vertices=2144 faces=1470"
					}
				],
				"metrics": {
					"dimensions": [
						18.0,
						14.0,
						2.735
					],
					"mesh_count": 199,
					"total_vertices": 2144,
					"total_faces": 1470,
					"material_count": 12,
					"total_non_manifold_edges": 0,
					"total_boundary_edges": 0,
					"blender_version": "5.3.1"
				},
				"screenshots": {
					"hero": "images/3d-bench/D03-hy4-hero.jpg",
					"front": "images/3d-bench/D03-hy4-front.jpg",
					"side": "images/3d-bench/D03-hy4-side.jpg",
					"top": "images/3d-bench/D03-hy4-top.jpg"
				},
				"model": "models/3d-bench/D03-hy4.glb",
				"glbBytes": 368624,
				"artifact": {
					"lines": 392,
					"bytes": 15641
				}
			}
		]
	},
	{
		"id": "D04",
		"slug": "spiral-staircase",
		"type": "3d",
		"category": "抽象",
		"sourcePid": "P11",
		"title": "螺旋楼梯",
		"titleEn": "Spiral Staircase",
		"tags": [
			"3D建模",
			"Blender",
			"Blender AI Arena",
			"抽象"
		],
		"source": "Blender AI Arena Prompt Set v1.0",
		"prompt": "A spiral staircase with twelve steps winding around a central column, with a handrail.",
		"focus": "程序化/参数化推理：数量精确的十二级台阶、绕柱旋转与扶手",
		"observation": "Astra 的楼梯有清晰的 12 级木质踏板、深色中心柱、双扶手与栏杆，几何节奏准确；Hy4 的楼梯同样有 12 级踏板、扶手与栏杆，但踏板形状更不规则、中心柱更粗，整体精度略低。",
		"verdict": "GPT-6.3 Astra 略胜",
		"builds": [
			{
				"modelId": "astra",
				"modelLabel": "GPT-6.3 Astra",
				"slug": "gpt-6.3-astra",
				"referenceFile": "D04-astra.py",
				"checks": [
					{
						"name": "scene.mesh-present",
						"passed": true,
						"detail": "meshes=208 objects=212"
					},
					{
						"name": "scene.materials",
						"passed": true,
						"detail": "materials=6"
					},
					{
						"name": "scene.vertices",
						"passed": true,
						"detail": "vertices=99359 faces=87466"
					}
				],
				"metrics": {
					"dimensions": [
						2.390899,
						2.390899,
						3.426977
					],
					"mesh_count": 208,
					"total_vertices": 99359,
					"total_faces": 87466,
					"material_count": 6,
					"total_non_manifold_edges": 0,
					"total_boundary_edges": 0,
					"blender_version": "5.3.1"
				},
				"screenshots": {
					"hero": "images/3d-bench/D04-astra-hero.jpg",
					"front": "images/3d-bench/D04-astra-front.jpg",
					"side": "images/3d-bench/D04-astra-side.jpg",
					"top": "images/3d-bench/D04-astra-top.jpg"
				},
				"model": "models/3d-bench/D04-astra.glb",
				"glbBytes": 2902648,
				"artifact": {
					"lines": 368,
					"bytes": 14517
				}
			},
			{
				"modelId": "hy4",
				"modelLabel": "Hy4 Flash (FREE)",
				"slug": "hy4flash-free",
				"referenceFile": "D04-hy4.py",
				"checks": [
					{
						"name": "scene.mesh-present",
						"passed": true,
						"detail": "meshes=81 objects=99"
					},
					{
						"name": "scene.materials",
						"passed": true,
						"detail": "materials=6"
					},
					{
						"name": "scene.vertices",
						"passed": true,
						"detail": "vertices=17684 faces=16800"
					}
				],
				"metrics": {
					"dimensions": [
						6.1,
						6.1,
						6.12
					],
					"mesh_count": 81,
					"total_vertices": 17684,
					"total_faces": 16800,
					"material_count": 6,
					"total_non_manifold_edges": 0,
					"total_boundary_edges": 0,
					"blender_version": "5.3.1"
				},
				"screenshots": {
					"hero": "images/3d-bench/D04-hy4-hero.jpg",
					"front": "images/3d-bench/D04-hy4-front.jpg",
					"side": "images/3d-bench/D04-hy4-side.jpg",
					"top": "images/3d-bench/D04-hy4-top.jpg"
				},
				"model": "models/3d-bench/D04-hy4.glb",
				"glbBytes": 1007884,
				"artifact": {
					"lines": 493,
					"bytes": 17921
				}
			}
		]
	}
];
