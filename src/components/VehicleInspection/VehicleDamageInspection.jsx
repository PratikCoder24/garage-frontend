
import {
    Suspense,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import { Canvas, useThree } from "@react-three/fiber";
import { Environment, useGLTF } from "@react-three/drei";
import { Vector3 } from "three";

const VIEWS = ["FRONT", "REAR", "LEFT", "RIGHT"];

const DAMAGE_TYPES = [
    "Scratched",
    "Dented",
    "Cracked",
    "Broken",
    "Damaged",
    "Good",
];

const DAMAGE_COLORS = {
    Scratched: "#f59e0b",
    Dented: "#ef4444",
    Cracked: "#a855f7",
    Broken: "#dc2626",
    Damaged: "#f97316",
    Good: "#16a34a",
};

const MOTORCYCLE_PARTS = {
    FRONT: [
        "Headlight",
        "Front Mudguard",
        "Front Tyre",
        "Left Mirror",
        "Right Mirror",
        "Handlebar",
    ],
    REAR: [
        "Rear Tyre",
        "Left Indicator",
        "Right Indicator",
        "Rear Panel",
    ],
    LEFT: [
        "Left Side Panel",
        "Rear Panel",
        "Exhaust",
        "Fuel Tank",
    ],
    RIGHT: [
        "Right Side Panel",
        "Rear Panel",
        "Fuel Tank",
    ],
};

const SCOOTER_PARTS = {
    FRONT: [
        "Left Mirror",
        "Right Mirror",
        "Headlight",
        "Left Side Panel",
        "Right Side Panel",
        "Front Tyre",
        "Front Mudguard",
    ],
    REAR: [
        "Rear Tyre",
        "Left Indicator",
        "Right Indicator",
        "Rear Panel",
    ],
    LEFT: [
        "Left Side Panel",
        "Rear Panel",
        "Floorboard",
        "Exhaust",
    ],
    RIGHT: [
        "Right Side Panel",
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
        const position =
            CAMERA_POSITIONS[view] || CAMERA_POSITIONS.LEFT;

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
            dpr={[1, 1.25]}
            camera={{ position: CAMERA_POSITIONS.LEFT, fov: 38 }}
            gl={{
                antialias: false,
                alpha: true,
                powerPreference: "high-performance",
            }}
        >
            <InspectionCamera view={view} />

            <color attach="background" args={["#eef2f7"]} />

            <ambientLight intensity={1.1} />

            <directionalLight
                position={[4, 7, 5]}
                intensity={2.2}
            />

            <Environment preset="studio" />

            <Suspense fallback={null}>
                {children}
            </Suspense>

            <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, -0.01, 0]}
            >
                <planeGeometry args={[10, 10]} />
                <meshBasicMaterial
                    color="#e2e8f0"
                    transparent
                    opacity={0.35}
                />
            </mesh>
        </Canvas>
    );
}

const MOTORCYCLE_HOTSPOTS = {
    FRONT: [
        ["Headlight", [0, 0.96, 0.48], [0.3, 0.2, 0.18]],
        ["Front Mudguard", [0, 0.56, 0.72], [0.42, 0.13, 0.35]],
        ["Front Tyre", [0, 0.3, 0.72], [0.3, 0.55, 0.3]],
        ["Left Mirror", [-0.32, 1.2, 0.48], [0.16, 0.18, 0.18]],
        ["Right Mirror", [0.32, 1.2, 0.48], [0.16, 0.18, 0.18]],
        ["Handlebar", [0, 1.13, 0.43], [0.65, 0.12, 0.16]],
    ],
    REAR: [
        ["Rear Tyre", [0, 0.31, -0.72], [0.3, 0.58, 0.3]],
        ["Left Indicator", [-0.27, 0.82, -0.88], [0.13, 0.12, 0.13]],
        ["Right Indicator", [0.27, 0.82, -0.88], [0.13, 0.12, 0.13]],
        ["Rear Panel", [0, 0.83, -0.91], [0.42, 0.3, 0.18]],
    ],
    LEFT: [
        ["Left Side Panel", [-0.22, 0.62, -0.4], [0.16, 0.34, 0.42]],
        ["Rear Panel", [-0.2, 0.78, -0.72], [0.16, 0.3, 0.3]],
        ["Exhaust", [-0.23, 0.4, -0.48], [0.16, 0.2, 0.65]],
        ["Fuel Tank", [-0.2, 0.83, 0.02], [0.16, 0.38, 0.55]],
    ],
    RIGHT: [
        ["Right Side Panel", [0.22, 0.62, -0.4], [0.16, 0.34, 0.42]],
        ["Rear Panel", [0.2, 0.78, -0.72], [0.16, 0.3, 0.3]],
        ["Fuel Tank", [0.2, 0.83, 0.02], [0.16, 0.38, 0.55]],
    ],
};

const SCOOTER_HOTSPOTS = {
    FRONT: [
        ["Left Mirror", [-0.31, 1.17, 0.49], [0.15, 0.17, 0.16]],
        ["Right Mirror", [0.31, 1.17, 0.49], [0.15, 0.17, 0.16]],
        ["Headlight", [0, 0.92, 0.64], [0.28, 0.18, 0.1]],
        ["Left Side Panel", [-0.2, 0.75, 0.46], [0.15, 0.62, 0.35]],
        ["Right Side Panel", [0.2, 0.75, 0.46], [0.15, 0.62, 0.35]],
        ["Front Tyre", [0, 0.23, 0.65], [0.28, 0.42, 0.28]],
        ["Front Mudguard", [0, 0.46, 0.66], [0.38, 0.12, 0.3]],
    ],
    REAR: [
        ["Rear Tyre", [0, 0.23, -0.65], [0.28, 0.42, 0.28]],
        ["Left Indicator", [-0.27, 0.73, -0.87], [0.12, 0.12, 0.1]],
        ["Right Indicator", [0.27, 0.73, -0.87], [0.12, 0.12, 0.1]],
        ["Rear Panel", [0, 0.68, -0.64], [0.42, 0.38, 0.35]],
    ],
    LEFT: [
        ["Left Side Panel", [-0.22, 0.62, -0.43], [0.14, 0.42, 0.45]],
        ["Rear Panel", [-0.2, 0.68, -0.64], [0.15, 0.38, 0.35]],
        ["Floorboard", [-0.2, 0.39, -0.02], [0.16, 0.13, 0.55]],
        ["Exhaust", [-0.23, 0.4, -0.48], [0.16, 0.2, 0.65]],
    ],
    RIGHT: [
        ["Right Side Panel", [0.22, 0.62, -0.43], [0.14, 0.42, 0.45]],
        ["Floorboard", [0.2, 0.39, -0.02], [0.16, 0.13, 0.55]],
    ],
};

function findMeshByPath(root, meshPath) {
    let found = null;

    root.traverse((object) => {
        if (
            object.isMesh &&
            object.userData.damageMeshPath === meshPath
        ) {
            found = object;
        }
    });

    return found;
}

function VehicleGLB({ path, onDamageClick, markingEnabled }) {
    const { scene } = useGLTF(path);

    const model = useMemo(() => {
        const clone = scene.clone(true);

        clone.traverse((object) => {
            if (object.isMesh) {
                object.castShadow = false;
                object.receiveShadow = false;

                const parts = [];
                let current = object;

                while (current && current !== clone) {
                    const parent = current.parent;

                    parts.unshift(
                        `${current.name || current.type}[${parent
                            ? parent.children.indexOf(current)
                            : 0
                        }]`
                    );

                    current = parent;
                }

                object.userData.damageMeshPath = parts.join("/");
            }
        });

        return clone;
    }, [scene]);

    return (
        <primitive
            object={model}
            onClick={(event) => {
                if (!markingEnabled || !event.object.isMesh) return;

                event.stopPropagation();
                onDamageClick(event, event.object);
            }}
        />
    );
}

function InspectionHotspot({
    name,
    position,
    size,
    selectedPart,
    onSelect,
    markingEnabled,
}) {
    const [hovered, setHovered] = useState(false);

    const active = selectedPart === name;
    const hotspotSize = size.map((value) => value * 1.15);

    return (
        <mesh
            position={position}
            raycast={markingEnabled ? () => null : undefined}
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
                opacity={active ? 0.35 : hovered ? 0.25 : 0.12}
                depthWrite={false}
            />
        </mesh>
    );
}

function DamageMark({ mark, groupRef }) {
    const meshRef = useRef();

    useEffect(() => {
        if (!meshRef.current || !groupRef.current) return;

        if (
            !mark?.meshPath ||
            !Array.isArray(mark.meshPosition) ||
            mark.meshPosition.length !== 3
        ) {
            return;
        }

        const targetMesh = findMeshByPath(
            groupRef.current,
            mark.meshPath
        );

        if (!targetMesh) return;

        const localPoint = new Vector3(...mark.meshPosition);

        const localNormal = new Vector3(
            ...(Array.isArray(mark.meshNormal)
                ? mark.meshNormal
                : [0, 1, 0])
        ).normalize();

        targetMesh.updateWorldMatrix(true, false);
        groupRef.current.updateWorldMatrix(true, false);

        const worldPoint = targetMesh.localToWorld(
            localPoint.clone()
        );

        const worldNormal = localNormal
            .transformDirection(targetMesh.matrixWorld);

        const groupLocalPoint = groupRef.current.worldToLocal(
            worldPoint.clone()
        );

        const groupLocalNormalEnd =
            groupRef.current.worldToLocal(
                worldPoint.clone().add(worldNormal)
            );

        const groupLocalNormal = groupLocalNormalEnd
            .sub(groupLocalPoint)
            .normalize();

        meshRef.current.position.copy(
            groupLocalPoint.addScaledVector(
                groupLocalNormal,
                0.008
            )
        );

        meshRef.current.quaternion.setFromUnitVectors(
            new Vector3(0, 0, 1),
            groupLocalNormal
        );
    }, [mark, groupRef]);

    return (
        <mesh ref={meshRef} scale={0.018} renderOrder={10}>
            <sphereGeometry args={[1, 12, 12]} />
            <meshBasicMaterial
                color={DAMAGE_COLORS[mark.damageType] || "#ef4444"}
                depthTest
                depthWrite={false}
            />
        </mesh>
    );
}

function VehicleModel({
    path,
    hotspots,
    view,
    selectedPart,
    onSelect,
    damageMarks,
    onAddDamageMark,
    damage,
    vehicleType,
    readOnly = false,
}) {
    const groupRef = useRef();

    const visibleHotspots = hotspots[view] || [];

    const markingEnabled =
        !readOnly && Boolean(selectedPart && damage);

    const handleDamageClick = (event, mesh) => {
        if (
            readOnly ||
            !groupRef.current ||
            !selectedPart ||
            !damage
        ) {
            return;
        }

        const meshPosition = mesh.worldToLocal(
            event.point.clone()
        );

        const worldNormal = event.face?.normal
            ? event.face.normal
                .clone()
                .transformDirection(mesh.matrixWorld)
            : new Vector3(0, 1, 0);

        const meshNormalEnd = mesh.worldToLocal(
            event.point.clone().add(worldNormal)
        );

        const meshNormal = meshNormalEnd
            .sub(meshPosition)
            .normalize();

        onAddDamageMark({
            id: `${Date.now()}-${Math.random()
                .toString(36)
                .slice(2)}`,
            vehicleType,
            part: selectedPart,
            damageType: damage,
            meshName: mesh.name,
            meshPath: mesh.userData.damageMeshPath,
            meshPosition: meshPosition.toArray(),
            meshNormal: meshNormal.toArray(),
            view,
        });
    };

    const visibleMarks = (damageMarks || []).filter(
        (mark) => mark.vehicleType === vehicleType
    );

    // Only marks with saved mesh coordinates can be positioned
    // precisely on the 3D model.
    const positionableMarks = visibleMarks.filter(
        (mark) =>
            mark.meshPath &&
            Array.isArray(mark.meshPosition) &&
            mark.meshPosition.length === 3
    );

    return (
        <group ref={groupRef} scale={1.12}>
            <VehicleGLB
                path={path}
                markingEnabled={markingEnabled}
                onDamageClick={handleDamageClick}
            />

            {/* Hotspots are hidden in read-only mode. */}
            {!readOnly && (
                <group
                    key={`${view}-${markingEnabled ? "marking" : "selecting"}`}
                >
                    {visibleHotspots.map(
                        ([name, position, size], index) => (
                            <InspectionHotspot
                                key={`${view}-${name}-${index}`}
                                name={name}
                                position={position}
                                size={size}
                                selectedPart={selectedPart}
                                onSelect={onSelect}
                                markingEnabled={markingEnabled}
                            />
                        )
                    )}
                </group>
            )}

            {/* Existing saved damage marks remain visible. */}
            {positionableMarks.map((mark, index) => (
                <DamageMark
                    key={mark.id || index}
                    mark={mark}
                    groupRef={groupRef}
                />
            ))}
        </group>
    );
}

function MotorcycleArtwork(props) {
    return (
        <InspectionScene view={props.view}>
            <VehicleModel
                {...props}
                path="/model/motorcycle.glb"
                hotspots={MOTORCYCLE_HOTSPOTS}
                vehicleType="MOTORCYCLE"
            />
        </InspectionScene>
    );
}

function ScooterArtwork(props) {
    return (
        <InspectionScene view={props.view}>
            <VehicleModel
                {...props}
                path="/model/scooter.glb"
                hotspots={SCOOTER_HOTSPOTS}
                vehicleType="SCOOTER"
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
    damageMarks = [],
    setDamageMarks,
    readOnly = false,
}) {
    const [view, setView] = useState("LEFT");
    const [selectedPart, setSelectedPart] = useState("");
    const [damage, setDamage] = useState("");

    if (!vehicleType) return null;

    const normalizedVehicleType =
        String(vehicleType).toUpperCase();

    const isMotorcycle =
        normalizedVehicleType === "MOTORCYCLE";

    const isScooter =
        normalizedVehicleType === "SCOOTER";

    if (!isMotorcycle && !isScooter) return null;

    const parts = isMotorcycle
        ? MOTORCYCLE_PARTS
        : SCOOTER_PARTS;

    const currentParts = parts[view] || [];

    const addDamageMark = (mark) => {
        if (readOnly || !setDamageMarks) return;

        setDamageMarks((previous = []) => [
            ...previous,
            mark,
        ]);
    };

    const undoLastDamageMark = () => {
        if (readOnly || !setDamageMarks) return;

        setDamageMarks((previous = []) => {
            const lastIndex = previous.findLastIndex(
                (mark) => mark.vehicleType === normalizedVehicleType
            );

            if (lastIndex === -1) return previous;

            return previous.filter(
                (_, index) => index !== lastIndex
            );
        });
    };

    const clearSelection = () => {
        if (readOnly) return;

        setSelectedPart("");
        setDamage("");
    };

    const selectDamage = (damageType) => {
        if (
            readOnly ||
            !selectedPart ||
            !setCondition
        ) {
            return;
        }

        const line = `${selectedPart} - ${damageType}`;

        setCondition((previous = "") => {
            const lines = previous
                .split("\n")
                .filter(Boolean)
                .filter(
                    (item) =>
                        !item.startsWith(`${selectedPart} - `)
                );

            lines.push(line);

            return lines.join("\n");
        });

        setDamage(damageType);
    };

    const changeView = (nextView) => {
        setView(nextView);

        if (!readOnly) {
            setSelectedPart("");
            setDamage("");
        }
    };

    const currentMarkCount = (damageMarks || []).filter(
        (mark) =>
            mark.vehicleType === normalizedVehicleType
    ).length;

    const marksWithPositions = (damageMarks || []).filter(
        (mark) =>
            mark.vehicleType === normalizedVehicleType &&
            mark.meshPath &&
            Array.isArray(mark.meshPosition) &&
            mark.meshPosition.length === 3
    ).length;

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
                        {readOnly
                            ? "View the recorded vehicle inspection and damage marks."
                            : "Select a view, then choose the damaged vehicle part."}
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
                                className={`rounded-lg px-4 py-2 text-xs font-bold tracking-wide transition ${
                                    view === item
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
                                        if (readOnly) return;

                                        setSelectedPart(part);
                                        setDamage("");
                                    }}
                                    damageMarks={damageMarks}
                                    onAddDamageMark={addDamageMark}
                                    damage={damage}
                                    readOnly={readOnly}
                                />
                            ) : (
                                <ScooterArtwork
                                    view={view}
                                    selectedPart={selectedPart}
                                    onSelect={(part) => {
                                        if (readOnly) return;

                                        setSelectedPart(part);
                                        setDamage("");
                                    }}
                                    damageMarks={damageMarks}
                                    onAddDamageMark={addDamageMark}
                                    damage={damage}
                                    readOnly={readOnly}
                                />
                            )}
                        </div>

                        <p className="pointer-events-none absolute bottom-3 text-[11px] text-slate-400">
                            {readOnly
                                ? "Saved damage marks are displayed on the vehicle"
                                : selectedPart && damage
                                    ? "Click the exact location on the vehicle to add a mark"
                                    : "Select a highlighted vehicle component"}
                        </p>
                    </div>

                    {!readOnly && (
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
                                        className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${
                                            selectedPart === part
                                                ? "border-blue-600 bg-blue-50 text-blue-700"
                                                : "border-slate-200 bg-white text-slate-600 hover:border-blue-300"
                                        }`}
                                    >
                                        {part}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <aside className="bg-white p-4">
                    {readOnly ? (
                        <>
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Inspection summary
                            </p>

                            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                    Vehicle type
                                </p>

                                <p className="mt-1 font-bold text-slate-800">
                                    {isMotorcycle ? "Motorcycle" : "Scooter"}
                                </p>
                            </div>

                            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                    Condition notes
                                </p>

                                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                                    {condition?.trim()
                                        ? condition
                                        : "No condition notes recorded."}
                                </p>
                            </div>

                            <div className="mt-3 rounded-xl border border-slate-200 p-3">
                                <p className="text-xs font-semibold text-slate-600">
                                    Visual damage marks
                                </p>

                                <p className="mt-1 text-lg font-bold text-slate-900">
                                    {currentMarkCount}
                                </p>

                                <p className="mt-1 text-xs text-slate-500">
                                    {marksWithPositions} marks have saved 3D positions.
                                </p>
                            </div>

                            {currentMarkCount > marksWithPositions && (
                                <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
                                    <p className="text-xs leading-5 text-amber-800">
                                        Some saved marks do not contain 3D position data and cannot be placed precisely on the model.
                                    </p>
                                </div>
                            )}
                        </>
                    ) : (
                        <>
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

                            {selectedPart && (
                                <button
                                    type="button"
                                    onClick={clearSelection}
                                    className="mt-2 w-full rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
                                >
                                    Undo Part Selection
                                </button>
                            )}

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
                                        className={`rounded-lg border px-2 py-3 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                                            damage === type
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
                                    Select a component and choose its condition.
                                    Then click the exact location on the 3D vehicle
                                    to add a visual damage mark. You can add multiple
                                    marks.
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

                            <div className="mt-4 rounded-lg border border-slate-200 p-3">
                                <p className="text-xs font-semibold text-slate-600">
                                    Visual marks added
                                </p>

                                <p className="mt-1 text-lg font-bold text-slate-900">
                                    {currentMarkCount}
                                </p>

                                <button
                                    type="button"
                                    onClick={undoLastDamageMark}
                                    disabled={currentMarkCount === 0}
                                    className="mt-3 w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Undo Last Mark
                                </button>
                            </div>
                        </>
                    )}
                </aside>
            </div>
        </section>
    );
}
