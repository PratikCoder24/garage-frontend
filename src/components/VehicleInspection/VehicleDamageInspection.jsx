
import { Suspense, useEffect, useMemo, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import {
    ContactShadows,
    Environment,
    useGLTF,
} from "@react-three/drei";

const VIEWS = ["FRONT", "REAR", "LEFT", "RIGHT"];

const DAMAGE_TYPES = [
    "Scratched",
    "Dented",
    "Cracked",
    "Broken",
    "Damaged",
    "Good",
];

const MOTORCYCLE_PARTS = {
    FRONT: [
        "Headlight",
        "Front Mudguard",
        "Front Tyre",
        "Left Indicator",
        "Right Indicator",
        "Left Mirror",
        "Right Mirror",
        "Handlebar",
    ],
    REAR: [
        "Tail Light",
        "Rear Mudguard",
        "Rear Tyre",
        "Left Indicator",
        "Right Indicator",
        "Number Plate",
        "Seat",
    ],
    LEFT: [
        "Fuel Tank",
        "Left Side Panel",
        "Left Mirror",
        "Left Indicator",
        "Front Mudguard",
        "Rear Mudguard",
        "Front Tyre",
        "Rear Tyre",
        "Seat",
        "Exhaust",
    ],
    RIGHT: [
        "Fuel Tank",
        "Right Side Panel",
        "Right Mirror",
        "Right Indicator",
        "Front Mudguard",
        "Rear Mudguard",
        "Front Tyre",
        "Rear Tyre",
        "Seat",
        "Exhaust",
    ],
};

const SCOOTER_PARTS = {
    FRONT: [
        "Front Panel",
        "Headlight",
        "Front Mudguard",
        "Front Tyre",
        "Left Indicator",
        "Right Indicator",
        "Left Mirror",
        "Right Mirror",
    ],
    REAR: [
        "Tail Light",
        "Rear Panel",
        "Rear Mudguard",
        "Rear Tyre",
        "Number Plate",
        "Seat",
        "Left Indicator",
        "Right Indicator",
    ],
    LEFT: [
        "Front Panel",
        "Left Side Panel",
        "Left Indicator",
        "Left Mirror",
        "Front Mudguard",
        "Rear Mudguard",
        "Front Tyre",
        "Rear Tyre",
        "Seat",
        "Floorboard",
    ],
    RIGHT: [
        "Front Panel",
        "Right Side Panel",
        "Right Indicator",
        "Right Mirror",
        "Front Mudguard",
        "Rear Mudguard",
        "Front Tyre",
        "Rear Tyre",
        "Seat",
        "Floorboard",
    ],
};



const CAMERA_POSITIONS = {
    FRONT: [0, 0.85, 2.65],
    REAR: [0, 0.85, -2.65],
    LEFT: [-3.85, 0.85, 0],
    RIGHT: [3.85, 0.85, 0],
};

function InspectionCamera({ view }) {
    const { camera } = useThree();

    useEffect(() => {
        const position = CAMERA_POSITIONS[view] || CAMERA_POSITIONS.LEFT;

        camera.position.set(...position);
        camera.up.set(0, 1, 0);
        camera.lookAt(0, 0.65, 0);
        camera.updateProjectionMatrix();
    }, [view, camera]);

    return null;
}

function InspectionScene({ view, children }) {
    return (
        <Canvas
            shadows
            dpr={[1, 2]}
            camera={{ position: CAMERA_POSITIONS.LEFT, fov: 38 }}
            gl={{ antialias: true, alpha: true }}
        >
            <InspectionCamera view={view} />

            <color attach="background" args={["#eef2f7"]} />

            <ambientLight intensity={1.1} />

            <directionalLight
                position={[4, 7, 5]}
                intensity={2.2}
                castShadow
                shadow-mapSize-width={2048}
                shadow-mapSize-height={2048}
            />

            <directionalLight
                position={[-4, 3, -4]}
                intensity={1.1}
            />

            <Environment preset="studio" />

            <Suspense fallback={null}>
                {children}
            </Suspense>

            <ContactShadows
                position={[0, 0.005, 0]}
                opacity={0.35}
                scale={5}
                blur={2.5}
                far={3}
            />

            <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, -0.01, 0]}
                receiveShadow
            >
                <planeGeometry args={[10, 10]} />
                <shadowMaterial opacity={0.12} />
            </mesh>
        </Canvas>
    );
}

// Load the actual GLB model and preserve its original materials.
function VehicleGLB({ path }) {
    const { scene } = useGLTF(path);

    const model = useMemo(() => {
        const clone = scene.clone(true);

        clone.traverse((object) => {
            if (object.isMesh) {
                object.castShadow = true;
                object.receiveShadow = true;
            }
        });

        return clone;
    }, [scene]);

    return <primitive object={model} />;
}

// Transparent hit areas make the actual model inspectable.
// The selected area becomes visible in blue.
function InspectionHotspot({
    name,
    position,
    size,
    selectedPart,
    onSelect,
}) {
    const [hovered, setHovered] = useState(false);

    const active = selectedPart === name;

    const hotspotSize = size.map((value) => value * 1.15);

    return (
        <mesh
            position={position}
            onClick={(event) => {
                event.stopPropagation();
                onSelect(name);
            }}
            onPointerOver={(event) => {
                event.stopPropagation();
                setHovered(true);
            }}
            onPointerOut={() => setHovered(false)}
        >
            <boxGeometry args={hotspotSize} />

            <meshBasicMaterial
                color={active ? "#0284c7" : "#38bdf8"}
                transparent
                opacity={active ? 0.42 : hovered ? 0.20 : 0.001}
                depthWrite={false}
            />
        </mesh>
    );
}

const MOTORCYCLE_HOTSPOTS = {
    FRONT: [
        ["Headlight", [0, 0.96, 0.48], [0.3, 0.2, 0.18]],
        ["Front Mudguard", [0, 0.56, 0.72], [0.42, 0.13, 0.35]],
        ["Front Tyre", [0, 0.3, 0.72], [0.3, 0.55, 0.3]],
        ["Left Indicator", [-0.3, 0.84, 0.48], [0.13, 0.12, 0.12]],
        ["Right Indicator", [0.3, 0.84, 0.48], [0.13, 0.12, 0.12]],
        ["Left Mirror", [-0.32, 1.2, 0.48], [0.16, 0.18, 0.18]],
        ["Right Mirror", [0.32, 1.2, 0.48], [0.16, 0.18, 0.18]],
        ["Handlebar", [0, 1.13, 0.43], [0.65, 0.12, 0.16]],
    ],

    REAR: [
        ["Tail Light", [0, 0.83, -0.91], [0.24, 0.17, 0.14]],
        ["Rear Mudguard", [0, 0.52, -0.83], [0.4, 0.15, 0.35]],
        ["Rear Tyre", [0, 0.31, -0.72], [0.3, 0.58, 0.3]],
        ["Left Indicator", [-0.27, 0.82, -0.88], [0.13, 0.12, 0.13]],
        ["Right Indicator", [0.27, 0.82, -0.88], [0.13, 0.12, 0.13]],
        ["Number Plate", [0, 0.63, -1.0], [0.25, 0.22, 0.06]],
        ["Seat", [0, 0.96, -0.55], [0.48, 0.2, 0.55]],
    ],

    LEFT: [
        ["Fuel Tank", [-0.2, 0.83, 0.02], [0.16, 0.38, 0.55]],
        ["Left Side Panel", [-0.22, 0.62, -0.4], [0.16, 0.34, 0.42]],
        ["Left Mirror", [-0.32, 1.2, 0.48], [0.16, 0.18, 0.18]],
        ["Left Indicator", [-0.27, 0.84, 0.48], [0.13, 0.12, 0.12]],
        ["Front Mudguard", [-0.05, 0.56, 0.72], [0.42, 0.13, 0.35]],
        ["Rear Mudguard", [-0.05, 0.52, -0.83], [0.4, 0.15, 0.35]],
        ["Front Tyre", [-0.04, 0.3, 0.72], [0.3, 0.55, 0.3]],
        ["Rear Tyre", [-0.04, 0.31, -0.72], [0.3, 0.58, 0.3]],
        ["Seat", [-0.18, 0.96, -0.55], [0.18, 0.2, 0.55]],
        ["Exhaust", [-0.23, 0.4, -0.48], [0.16, 0.2, 0.65]],
    ],

    RIGHT: [
        ["Fuel Tank", [0.2, 0.83, 0.02], [0.16, 0.38, 0.55]],
        ["Right Side Panel", [0.22, 0.62, -0.4], [0.16, 0.34, 0.42]],
        ["Right Mirror", [0.32, 1.2, 0.48], [0.16, 0.18, 0.18]],
        ["Right Indicator", [0.27, 0.84, 0.48], [0.13, 0.12, 0.12]],
        ["Front Mudguard", [0.05, 0.56, 0.72], [0.42, 0.13, 0.35]],
        ["Rear Mudguard", [0.05, 0.52, -0.83], [0.4, 0.15, 0.35]],
        ["Front Tyre", [0.04, 0.3, 0.72], [0.3, 0.55, 0.3]],
        ["Rear Tyre", [0.04, 0.31, -0.72], [0.3, 0.58, 0.3]],
        ["Seat", [0.18, 0.96, -0.55], [0.18, 0.2, 0.55]],
        ["Exhaust", [0.23, 0.4, -0.48], [0.16, 0.2, 0.65]],
    ],
};

const SCOOTER_HOTSPOTS = {
    FRONT: [
        ["Front Panel", [0, 0.78, 0.48], [0.42, 0.62, 0.22]],
        ["Headlight", [0, 0.92, 0.64], [0.28, 0.18, 0.1]],
        ["Front Mudguard", [0, 0.46, 0.66], [0.38, 0.12, 0.3]],
        ["Front Tyre", [0, 0.23, 0.65], [0.28, 0.42, 0.28]],
        ["Left Indicator", [-0.27, 0.76, 0.57], [0.12, 0.12, 0.12]],
        ["Right Indicator", [0.27, 0.76, 0.57], [0.12, 0.12, 0.12]],
        ["Left Mirror", [-0.31, 1.17, 0.49], [0.15, 0.17, 0.16]],
        ["Right Mirror", [0.31, 1.17, 0.49], [0.15, 0.17, 0.16]],
    ],

    REAR: [
        ["Tail Light", [0, 0.77, -0.89], [0.25, 0.16, 0.1]],
        ["Rear Panel", [0, 0.68, -0.64], [0.42, 0.38, 0.35]],
        ["Rear Mudguard", [0, 0.45, -0.75], [0.38, 0.12, 0.3]],
        ["Rear Tyre", [0, 0.23, -0.65], [0.28, 0.42, 0.28]],
        ["Number Plate", [0, 0.53, -0.96], [0.24, 0.2, 0.05]],
        ["Seat", [0, 0.94, -0.25], [0.48, 0.2, 0.65]],
        ["Left Indicator", [-0.27, 0.73, -0.87], [0.12, 0.12, 0.1]],
        ["Right Indicator", [0.27, 0.73, -0.87], [0.12, 0.12, 0.1]],
    ],

    LEFT: [
        ["Front Panel", [-0.2, 0.75, 0.46], [0.15, 0.62, 0.35]],
        ["Left Side Panel", [-0.22, 0.62, -0.43], [0.14, 0.42, 0.45]],
        ["Left Indicator", [-0.27, 0.76, 0.57], [0.12, 0.12, 0.12]],
        ["Left Mirror", [-0.31, 1.17, 0.49], [0.15, 0.17, 0.16]],
        ["Front Mudguard", [-0.04, 0.46, 0.66], [0.38, 0.12, 0.3]],
        ["Rear Mudguard", [-0.04, 0.45, -0.75], [0.38, 0.12, 0.3]],
        ["Front Tyre", [-0.04, 0.23, 0.65], [0.28, 0.42, 0.28]],
        ["Rear Tyre", [-0.04, 0.23, -0.65], [0.28, 0.42, 0.28]],
        ["Seat", [-0.18, 0.94, -0.25], [0.18, 0.2, 0.65]],
        ["Floorboard", [-0.2, 0.39, -0.02], [0.16, 0.13, 0.55]],
    ],

    RIGHT: [
        ["Front Panel", [0.2, 0.75, 0.46], [0.15, 0.62, 0.35]],
        ["Right Side Panel", [0.22, 0.62, -0.43], [0.14, 0.42, 0.45]],
        ["Right Indicator", [0.27, 0.76, 0.57], [0.12, 0.12, 0.12]],
        ["Right Mirror", [0.31, 1.17, 0.49], [0.15, 0.17, 0.16]],
        ["Front Mudguard", [0.04, 0.46, 0.66], [0.38, 0.12, 0.3]],
        ["Rear Mudguard", [0.04, 0.45, -0.75], [0.38, 0.12, 0.3]],
        ["Front Tyre", [0.04, 0.23, 0.65], [0.28, 0.42, 0.28]],
        ["Rear Tyre", [0.04, 0.23, -0.65], [0.28, 0.42, 0.28]],
        ["Seat", [0.18, 0.94, -0.25], [0.18, 0.2, 0.65]],
        ["Floorboard", [0.2, 0.39, -0.02], [0.16, 0.13, 0.55]],
    ],
};

function VehicleModel({
    path,
    hotspots,
    view,
    selectedPart,
    onSelect,
}) {
    const visibleHotspots = hotspots[view] || [];

    return (
        <group scale={1.12}>
            <VehicleGLB path={path} />

            {visibleHotspots.map(([name, position, size], index) => (
                <InspectionHotspot
                    key={`${view}-${name}-${index}`}
                    name={name}
                    position={position}
                    size={size}
                    selectedPart={selectedPart}
                    onSelect={onSelect}
                />
            ))}
        </group>
    );
}

function MotorcycleArtwork({ view, selectedPart, onSelect }) {
    return (
        <InspectionScene view={view}>
            <VehicleModel
                path="/model/motorcycle.glb"
                hotspots={MOTORCYCLE_HOTSPOTS}
                view={view}
                selectedPart={selectedPart}
                onSelect={onSelect}
            />
        </InspectionScene>
    );
}

function ScooterArtwork({ view, selectedPart, onSelect }) {
    return (
        <InspectionScene view={view}>
            <VehicleModel
                path="/model/scooter.glb"
                hotspots={SCOOTER_HOTSPOTS}
                view={view}
                selectedPart={selectedPart}
                onSelect={onSelect}
            />
        </InspectionScene>
    );
}

useGLTF.preload("/model/motorcycle.glb");
useGLTF.preload("/model/scooter.glb");


export default function VehicleDamageInspection({
    vehicleType,
    condition = "",
    setCondition,
}) {
    const [view, setView] = useState("LEFT");
    const [selectedPart, setSelectedPart] = useState("");
    const [damage, setDamage] = useState("");

    if (!vehicleType) return null;

    const isMotorcycle = vehicleType === "MOTORCYCLE";
    const parts = isMotorcycle ? MOTORCYCLE_PARTS : SCOOTER_PARTS;
    const currentParts = parts[view] || [];

    const selectDamage = (damageType) => {
        if (!selectedPart || !setCondition) return;

        const line = `${selectedPart} - ${damageType}`;

        setCondition((previous = "") => {
            const lines = previous
                .split("\n")
                .filter(Boolean)
                .filter((item) => !item.startsWith(`${selectedPart} - `));

            lines.push(line);
            return lines.join("\n");
        });

        setDamage(damageType);
    };

    const changeView = (nextView) => {
        setView(nextView);
        setSelectedPart("");
        setDamage("");
    };

    return (
        <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-950 px-5 py-4 text-white">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-300">
                        Workshop inspection
                    </p>
                    <h3 className="mt-1 text-lg font-bold">
                        Vehicle Damage Inspection
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                        Select a view, then choose the damaged vehicle part.
                    </p>
                </div>

                <span className="rounded-full border border-blue-400/30 bg-blue-400/10 px-3 py-1.5 text-xs font-semibold text-blue-200">
                    {isMotorcycle ? "MOTORCYCLE" : "SCOOTER"}
                </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_270px]">
                <div className="min-w-0 border-b border-slate-200 lg:border-b-0 lg:border-r">
                    <div className="flex flex-wrap gap-2 border-b border-slate-200 bg-slate-50 p-3">
                        {VIEWS.map((item) => (
                            <button
                                key={item}
                                type="button"
                                onClick={() => changeView(item)}
                                className={`rounded-lg px-4 py-2 text-xs font-bold tracking-wide transition ${view === item
                                    ? "bg-blue-600 text-white shadow-sm"
                                    : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-blue-50"
                                    }`}
                            >
                                {item}
                            </button>
                        ))}
                    </div>

                    <div className="relative flex min-h-75 items-center justify-center bg-linear-to-b from-slate-50 to-slate-100 p-4">
                        <div className="pointer-events-none absolute left-4 top-4 text-[10px] font-bold tracking-[0.2em] text-slate-400">
                            {view} VIEW
                        </div>

                        <div className="h-67.5 w-full max-w-150">
                            {isMotorcycle ? (
                                <MotorcycleArtwork
                                    view={view}
                                    selectedPart={selectedPart}
                                    onSelect={(part) => {
                                        setSelectedPart(part);
                                        setDamage("");
                                    }}
                                />
                            ) : (
                                <ScooterArtwork
                                    view={view}
                                    selectedPart={selectedPart}
                                    onSelect={(part) => {
                                        setSelectedPart(part);
                                        setDamage("");
                                    }}
                                />
                            )}
                        </div>

                        <p className="pointer-events-none absolute bottom-3 text-[11px] text-slate-400">
                            Select a highlighted vehicle component
                        </p>
                    </div>

                    <div className="border-t border-slate-200 p-4">
                        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                            Parts in this view
                        </p>

                        <div className="flex flex-wrap gap-2">
                            {currentParts.map((part) => (
                                <button
                                    type="button"
                                    key={part}
                                    onClick={() => {
                                        setSelectedPart(part);
                                        setDamage("");
                                    }}
                                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${selectedPart === part
                                        ? "border-blue-600 bg-blue-50 text-blue-700"
                                        : "border-slate-200 bg-white text-slate-600 hover:border-blue-300"
                                        }`}
                                >
                                    {part}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <aside className="bg-white p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Damage details
                    </p>

                    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Selected component
                        </p>
                        <p className="mt-1 min-h-6 font-bold text-slate-800">
                            {selectedPart || "No part selected"}
                        </p>
                    </div>

                    <p className="mb-3 mt-5 text-xs font-semibold text-slate-600">
                        Select condition
                    </p>

                    <div className="grid grid-cols-2 gap-2">
                        {DAMAGE_TYPES.map((type) => (
                            <button
                                key={type}
                                type="button"
                                disabled={!selectedPart}
                                onClick={() => selectDamage(type)}
                                className={`rounded-lg border px-2 py-3 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${damage === type
                                    ? "border-blue-600 bg-blue-600 text-white"
                                    : "border-slate-200 bg-white text-slate-600 hover:border-blue-400 hover:bg-blue-50"
                                    }`}
                            >
                                {type}
                            </button>
                        ))}
                    </div>

                    <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-3">
                        <p className="text-xs font-bold text-blue-800">
                            Inspection instructions
                        </p>
                        <p className="mt-1 text-xs leading-5 text-blue-700">
                            Select a component and choose its condition. The result is added to Condition Notes automatically.
                        </p>
                    </div>

                    {selectedPart && damage && (
                        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                            <p className="text-xs font-semibold text-emerald-700">
                                Condition recorded in the form
                            </p>
                            <p className="mt-1 text-sm font-bold text-emerald-900">
                                {selectedPart} - {damage}
                            </p>
                        </div>
                    )}
                </aside>
            </div>
        </section>
    );
}
