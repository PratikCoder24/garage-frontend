
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";

import {
    fetchJobCardById,
    clearSelectedJobCard,
    getFuelReadingByJobCardId,
} from "../../features/jobcard/JobCardSlice";

import { fetchAllVehicles } from "../../features/vehicle/VehicleReducer";

import VehicleDamageInspection from "../VehicleInspection/VehicleDamageInspection";

const Field = ({ label, children }) => (
    <div>
        <p className="text-xs text-gray-400">{label}</p>
        <p className="mt-0.5 text-sm font-medium text-gray-800">
            {children ?? "-"}
        </p>
    </div>
);

const getFuelReadingRecord = (response) => {
    if (!response) return null;

    let data = response?.data ?? response;

    if (data?.data) {
        data = data.data;
    }

    const record = Array.isArray(data) ? data[0] : data;

    return record?.inReading ?? null;
};

const parseDamageMarks = (raw) => {
    if (Array.isArray(raw)) return raw;

    if (typeof raw === "string" && raw.trim()) {
        try {
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    return [];
};

const formatStatus = (value) =>
    value ? String(value).replaceAll("_", " ") : "-";

const JobCardModal = ({ jobCardId, isOpen, onClose }) => {
    const dispatch = useDispatch();

    const {
        selectedJobCard,
        isLoadingSelectedJobCard,
        error,
    } = useSelector((state) => state.jobcards);

    const vehicles = useSelector(
        (state) => state.vehicles?.vehicles ?? []
    );

    const [fuelReadingResponse, setFuelReadingResponse] = useState(null);

    // Fetch job card, fuel reading and vehicle list.
    useEffect(() => {
        if (!isOpen || !jobCardId) return;

        let cancelled = false;

        const loadDetails = async () => {
            setFuelReadingResponse(null);

            dispatch(clearSelectedJobCard());

            // Load vehicle list for vehicle type lookup.
            dispatch(fetchAllVehicles());

            // Load job card.
            try {
                await dispatch(fetchJobCardById(jobCardId)).unwrap();
            } catch (err) {
                if (!cancelled) {
                    toast.error(
                        err?.message || "Failed to load job card details"
                    );
                }
                return;
            }

            if (cancelled) return;

            // Load fuel reading.
            try {
                const fuelResult = await dispatch(
                    getFuelReadingByJobCardId(jobCardId)
                ).unwrap();

                if (!cancelled) {
                    setFuelReadingResponse(fuelResult);
                }
            } catch {
                if (!cancelled) {
                    setFuelReadingResponse(null);
                }
            }
        };

        loadDetails();

        return () => {
            cancelled = true;
            dispatch(clearSelectedJobCard());
        };
    }, [isOpen, jobCardId, dispatch]);

    const fuelReading = useMemo(
        () => getFuelReadingRecord(fuelReadingResponse),
        [fuelReadingResponse]
    );

    const damageMarks = useMemo(() => {
        try {
            const raw = selectedJobCard?.damageMarks;

            if (Array.isArray(raw)) return raw;
            if (typeof raw === "string") return JSON.parse(raw);

            return [];
        } catch (error) {
            console.error("Failed to parse damage marks:", error);
            return [];
        }
    }, [selectedJobCard?.damageMarks]);

    // Match vehicle using registration number.
    const matchedVehicle = useMemo(() => {
        const jobCardVehicleNumber = selectedJobCard?.vehicleNumber
            ?.trim()
            .toUpperCase();

        if (!jobCardVehicleNumber || !Array.isArray(vehicles)) {
            return null;
        }

        return vehicles.find(
            (vehicle) =>
                vehicle?.vehicleNumber?.trim().toUpperCase() ===
                jobCardVehicleNumber
        ) ?? null;
    }, [vehicles, selectedJobCard?.vehicleNumber]);

    // Get vehicle type from vehicle list API.
    const vehicleType = String(
        matchedVehicle?.vehicleType ?? ""
    ).trim().toUpperCase();

    if (!isOpen) return null;
    console.log("DAMAGE MARKS FROM API:", selectedJobCard?.damageMarks);
    console.log("PARSED DAMAGE MARKS:", damageMarks);
    console.log("MATCHED VEHICLE:", matchedVehicle);
    console.log("VEHICLE TYPE:", vehicleType);

    const services = Array.isArray(selectedJobCard?.services)
        ? selectedJobCard.services
        : [];

    const parts = Array.isArray(selectedJobCard?.parts)
        ? selectedJobCard.parts
        : [];

    const conditionNotes =
        selectedJobCard?.conditionNotes ??
        selectedJobCard?.condition ??
        "";

    const servicesTotal = Number(selectedJobCard?.estimate ?? 0);
    const partsTotal = Number(selectedJobCard?.partsTotal ?? 0);

    const grandTotal = Number(
        selectedJobCard?.grandTotal ?? servicesTotal + partsTotal
    );

    const fuelMethod =
        fuelReading?.fuelMethod ??
        fuelReading?.recordingMethod ??
        fuelReading?.method ??
        fuelReading?.readingMode;

    const fuelLevel =
        fuelReading?.fuelLevel ??
        fuelReading?.fuelLevelPercentage ??
        fuelReading?.fuelPercentage ??
        fuelReading?.estimatedFuelLevel;

    const meterStatus =
        fuelReading?.meterStatus ??
        fuelReading?.fuelMeterStatus;

    const reserveStatus =
        fuelReading?.reserveStatus ??
        fuelReading?.fuelReserveStatus;

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4">

            <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">

                {/* Header */}
                <div className="flex shrink-0 items-start justify-between border-b px-4 py-3">
                    <div className="min-w-0">
                        <h2 className="text-lg font-bold text-gray-900">
                            Job Card #{selectedJobCard?.id ?? jobCardId}
                        </h2>

                        <p className="truncate text-sm text-gray-500">
                            {selectedJobCard?.customerName || "-"}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-2xl leading-none text-gray-500"
                    >
                        ×
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-4">

                    {isLoadingSelectedJobCard && (
                        <div className="py-10 text-center text-sm text-gray-500">
                            Loading job card...
                        </div>
                    )}

                    {error && !isLoadingSelectedJobCard && (
                        <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
                            {typeof error === "string"
                                ? error
                                : error?.message || "Failed to load job card."}
                        </div>
                    )}

                    {selectedJobCard && !isLoadingSelectedJobCard && (
                        <div className="space-y-5">

                            {/* Job Card Details */}
                            <div className="grid grid-cols-2 gap-4 rounded-xl bg-gray-50 p-4">

                                <Field label="Customer">
                                    {selectedJobCard.customerName || "-"}
                                </Field>

                                <Field label="Vehicle">
                                    {selectedJobCard.vehicleNumber || "-"}
                                </Field>

                                <Field label="Status">
                                    {selectedJobCard.status || "-"}
                                </Field>

                                <Field label="Created">
                                    {selectedJobCard.createdAt || "-"}
                                </Field>

                                <Field label="Delivery Date">
                                    {selectedJobCard.deliveryDate || "-"}
                                </Field>

                                <div className="col-span-2 rounded-lg bg-white p-3">
                                    <h4 className="mb-2 text-sm font-semibold text-gray-800">
                                        Vehicle Condition Notes
                                    </h4>

                                    <p className="whitespace-pre-line text-sm text-gray-600">
                                        {conditionNotes.trim()
                                            ? conditionNotes
                                            : "No condition notes recorded"}
                                    </p>
                                </div>
                            </div>

                            {/* 3D Damage Inspection */}
                            <div className="rounded-xl border border-gray-200 p-3">
                                <h3 className="mb-3 font-semibold text-gray-800">
                                    Damage Inspection
                                </h3>

                                {vehicleType === "MOTORCYCLE" ||
                                    vehicleType === "SCOOTER" ? (
                                    <VehicleDamageInspection
                                        vehicleType={vehicleType}
                                        condition={selectedJobCard?.conditionNotes || ""}
                                        damageMarks={damageMarks}
                                        readOnly={true}
                                    />
                                ) : (
                                    <div className="rounded-xl bg-yellow-50 p-4 text-sm text-yellow-700">
                                        {matchedVehicle
                                            ? `Unsupported vehicle type: ${vehicleType || "Not available"}`
                                            : "Vehicle type could not be found in the vehicle list."}
                                    </div>
                                )}

                                {damageMarks.length === 0 && (
                                    <p className="mt-2 text-sm text-gray-500">
                                        No damage marks recorded.
                                    </p>
                                )}
                            </div>

                            {/* Fuel Reading */}
                            <div className="rounded-xl bg-gray-50 p-4">
                                <h3 className="mb-3 font-semibold text-gray-800">
                                    Fuel Reading
                                </h3>

                                {fuelReading ? (
                                    <div className="grid grid-cols-2 gap-4">

                                        <Field label="Fuel Level">
                                            {fuelLevel != null
                                                ? `${fuelLevel}%`
                                                : "-"}
                                        </Field>

                                        <Field label="Reading Mode">
                                            {formatStatus(fuelMethod)}
                                        </Field>

                                        <Field label="Meter Status">
                                            {formatStatus(meterStatus)}
                                        </Field>

                                        <Field label="Reserve Status">
                                            {formatStatus(reserveStatus)}
                                        </Field>

                                        <div className="col-span-2">
                                            <Field label="Recorded At">
                                                {fuelReading.recordedAt
                                                    ? new Date(
                                                        fuelReading.recordedAt
                                                    ).toLocaleString()
                                                    : "-"}
                                            </Field>
                                        </div>
                                    </div>
                                ) : (
                                    <p className="text-sm text-gray-500">
                                        No fuel reading recorded
                                    </p>
                                )}
                            </div>

                            {/* Services */}
                            <div>
                                <div className="mb-2 flex items-center justify-between">
                                    <h3 className="font-semibold text-gray-800">
                                        Services
                                    </h3>

                                    <span className="text-sm font-semibold text-gray-700">
                                        ₹{servicesTotal.toFixed(2)}
                                    </span>
                                </div>

                                {services.length === 0 ? (
                                    <div className="rounded-xl border border-dashed p-4 text-sm text-gray-400">
                                        No services
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {services.map((service, index) => (
                                            <div
                                                key={service?.id ?? index}
                                                className="flex items-center justify-between gap-3 rounded-xl border px-4 py-3"
                                            >
                                                <p className="text-sm font-medium text-gray-700">
                                                    {service?.serviceName || "-"}
                                                </p>

                                                <span className="shrink-0 text-sm font-semibold text-gray-800">
                                                    ₹{Number(
                                                        service?.labourFee ?? 0
                                                    ).toFixed(2)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Parts */}
                            <div>
                                <div className="mb-2 flex items-center justify-between">
                                    <h3 className="font-semibold text-gray-800">
                                        Parts
                                    </h3>

                                    <span className="text-sm font-semibold text-gray-700">
                                        ₹{partsTotal.toFixed(2)}
                                    </span>
                                </div>

                                {parts.length === 0 ? (
                                    <div className="rounded-xl border border-dashed p-4 text-sm text-gray-400">
                                        No parts
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {parts.map((part, index) => {
                                            const quantity = Number(
                                                part?.quantity ?? 1
                                            );

                                            const price = Number(
                                                part?.priceUsed ?? 0
                                            );

                                            const total = quantity * price;

                                            return (
                                                <div
                                                    key={part?.id ?? index}
                                                    className="rounded-xl border px-4 py-3"
                                                >
                                                    <div className="flex items-center justify-between gap-3">
                                                        <p className="text-sm font-medium text-gray-700">
                                                            {part?.partName || "-"}
                                                        </p>

                                                        <p className="shrink-0 text-sm font-semibold text-gray-800">
                                                            ₹{total.toFixed(2)}
                                                        </p>
                                                    </div>

                                                    <p className="mt-1 text-xs text-gray-500">
                                                        {quantity} × ₹{price.toFixed(2)}
                                                    </p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Grand Total */}
                            <div className="flex items-center justify-between border-t pt-4">
                                <span className="text-base font-semibold text-gray-800">
                                    Grand Total
                                </span>

                                <span className="text-2xl font-bold text-blue-600">
                                    ₹{grandTotal.toFixed(2)}
                                </span>
                            </div>

                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="shrink-0 border-t bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full rounded-xl border border-gray-200 py-3 font-medium text-gray-700"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default JobCardModal;
