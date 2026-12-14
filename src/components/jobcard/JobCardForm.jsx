
import { useEffect, useMemo, useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";

import { fetchAllCustomers } from "../../features/customer/CustomerReducer";
import { fetchAllVehicles } from "../../features/vehicle/VehicleReducer";
import { fetchAllServices } from "../../features/servicess/ServiceReducer";
import { fetchAllParts } from "../../features/parts/PartsReducer";

import VehicleDamageInspection from "../VehicleInspection/VehicleDamageInspection";

import {
    fetchJobCardById,
    createJobCard,
    addServiceToJobCard,
    addPartToJobCard,
    saveFuelInReading,
    getFuelReadingByJobCardId,
    analyzeFuelImage,
    removeService,
    removePart,
    updateLabourFee,
    updatePriceUsed,
    clearSelectedJobCard,
} from "../../features/jobcard/JobCardSlice";

/* ---------- Helpers ---------- */

const getCustomerName = (item) =>
    item?.name ?? item?.customerName ?? "";

const getVehicleNumber = (item) =>
    item?.vehicleNumber ?? item?.registrationNumber ?? "";

const getServiceName = (item) =>
    item?.serviceName ?? item?.name ?? "";

const getServiceCharge = (item) =>
    Number(item?.serviceCharge ?? item?.defaultFee ?? item?.labourFee ?? 0);

const getPartName = (item) =>
    item?.partsName ?? item?.partName ?? item?.name ?? "";

const getPartPrice = (item) =>
    Number(item?.price ?? item?.priceUsed ?? 0);

const formatDateForInput = (date) => {
    if (!date) return "";

    const value = String(date);
    const parts = value.split("-");

    if (parts[0]?.length === 2) {
        const [day, month, year] = parts;
        return `${year}-${month}-${day}`;
    }

    return value;
};

/*
 * The fuel endpoint may return one reading or a collection.
 * This helper supports the common response shapes without
 * changing the API response.
 */
const getFuelReadingRecord = (response) => {
    if (!response) return null;

    const data = response.data ?? response;

    if (Array.isArray(data)) {
        return (
            data.find(
                (item) =>
                    item?.readingType === "IN" ||
                    item?.type === "IN" ||
                    item?.readingType === "INCOMING"
            ) ?? data[0] ?? null
        );
    }

    if (Array.isArray(data?.fuelReadings)) {
        return getFuelReadingRecord(data.fuelReadings);
    }

    return (
        data?.inReading ??
        data?.fuelInReading ??
        data?.fuelReading ??
        data?.reading ??
        data
    );
};

const inputClass =
    "w-full min-w-0 rounded-xl border border-gray-200 bg-white px-3 py-3 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-gray-100";

const labelClass =
    "mb-1.5 block text-sm font-medium text-gray-700";

const dropdownClass =
    "absolute z-40 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-lg";

const optionClass =
    "flex min-h-12 w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm hover:bg-gray-50 active:bg-gray-100";

const removeBtnClass =
    "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-50 text-xl leading-none text-red-500";

/* ---------- Fuel Gauge ---------- */

const FuelGauge = ({ value, onChange, readOnly = false }) => {
    const percentage = Math.max(0, Math.min(100, Number(value) || 0));

    const centerX = 70;
    const centerY = 70;
    const radius = 50;
    const circumference = Math.PI * radius;

    const angle = Math.PI / 2 + (percentage / 100) * Math.PI;

    const markerX = centerX + radius * Math.cos(angle);
    const markerY = centerY + radius * Math.sin(angle);

    const updateFuel = (event) => {
        if (readOnly || !onChange) return;

        const svg = event.currentTarget;
        const rect = svg.getBoundingClientRect();

        const x = ((event.clientX - rect.left) / rect.width) * 110;
        const y = ((event.clientY - rect.top) / rect.height) * 150;

        const dx = x - centerX;
        const dy = y - centerY;

        let angle = Math.atan2(dy, dx);

        if (angle < 0) angle += 2 * Math.PI;

        angle = Math.max(
            Math.PI / 2,
            Math.min((3 * Math.PI) / 2, angle)
        );

        const nextValue = Math.round(
            ((angle - Math.PI / 2) / Math.PI) * 100
        );

        onChange(String(nextValue));
    };

    return (
        <div className="flex flex-col items-center select-none">
            <span className="mb-1 text-2xl font-bold text-blue-600">
                {percentage}%
            </span>

            <svg
                viewBox="0 0 110 150"
                className={`h-36 w-28 touch-none ${
                    readOnly ? "cursor-default" : "cursor-pointer"
                }`}
                onPointerDown={
                    readOnly
                        ? undefined
                        : (event) => {
                              event.currentTarget.setPointerCapture(
                                  event.pointerId
                              );
                              updateFuel(event);
                          }
                }
                onPointerMove={
                    readOnly
                        ? undefined
                        : (event) => {
                              if (
                                  event.currentTarget.hasPointerCapture(
                                      event.pointerId
                                  )
                              ) {
                                  updateFuel(event);
                              }
                          }
                }
            >
                <path
                    d="M 70 120 A 50 50 0 0 1 70 20"
                    fill="none"
                    stroke="#E5E7EB"
                    strokeWidth="10"
                    strokeLinecap="round"
                />

                <path
                    d="M 70 120 A 50 50 0 0 1 70 20"
                    fill="none"
                    stroke="#16A34A"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={`${
                        (percentage / 100) * circumference
                    } ${circumference}`}
                />

                <circle
                    cx={markerX}
                    cy={markerY}
                    r="7"
                    fill="#16A34A"
                    stroke="white"
                    strokeWidth="2"
                />

                <text x="78" y="125" fontSize="11" fill="#6B7280">
                    E
                </text>
                <text x="12" y="75" fontSize="10" fill="#6B7280">
                    ½
                </text>
                <text x="78" y="20" fontSize="11" fill="#6B7280">
                    F
                </text>
            </svg>

            <p className="mt-1 text-center text-xs text-gray-500">
                {readOnly ? "Saved fuel reading" : "Tap or drag to adjust"}
            </p>
        </div>
    );
};

/* ---------- Step Indicator ---------- */

const WIZARD_STEPS = [
    "Customer & Vehicle",
    "Inspection & Fuel",
    "Services & Parts",
    "Review",
];

const StepIndicator = ({ currentStep }) => (
    <div className="border-b bg-white px-4 py-4 sm:px-6">
        <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-gray-800">
                Step {currentStep} of {WIZARD_STEPS.length}
            </p>

            <p className="truncate text-xs font-medium text-blue-600">
                {WIZARD_STEPS[currentStep - 1]}
            </p>
        </div>

        <div className="flex gap-2">
            {WIZARD_STEPS.map((step, index) => {
                const stepNumber = index + 1;
                const isComplete = stepNumber < currentStep;
                const isCurrent = stepNumber === currentStep;

                return (
                    <div
                        key={step}
                        className={`h-1.5 flex-1 rounded-full ${
                            isComplete || isCurrent
                                ? "bg-blue-600"
                                : "bg-gray-200"
                        }`}
                    />
                );
            })}
        </div>

        <div className="mt-3 hidden grid-cols-4 gap-2 sm:grid">
            {WIZARD_STEPS.map((step, index) => {
                const stepNumber = index + 1;

                return (
                    <p
                        key={step}
                        className={`text-center text-xs ${
                            stepNumber === currentStep
                                ? "font-semibold text-blue-600"
                                : stepNumber < currentStep
                                  ? "font-medium text-gray-700"
                                  : "text-gray-400"
                        }`}
                    >
                        {step}
                    </p>
                );
            })}
        </div>
    </div>
);

/* ---------- Main Form ---------- */

const JobCardForm = ({ jobCardId, isOpen, onClose }) => {
    const dispatch = useDispatch();

    const {
        selectedJobCard,
        isLoadingSelectedJobCard,
        isSaving,
    } = useSelector((state) => state.jobcards);

    const customers =
        useSelector((state) => state.customers?.customers) || [];

    const vehicles =
        useSelector((state) => state.vehicles?.vehicles) || [];

    const services =
        useSelector((state) => state.services?.services) || [];

    const parts =
        useSelector((state) => state.parts?.parts) || [];

    const [currentStep, setCurrentStep] = useState(1);

    const [customerId, setCustomerId] = useState("");
    const [vehicleId, setVehicleId] = useState("");

    const selectedVehicle = vehicles.find(
        (vehicle) =>
            String(vehicle.id ?? vehicle.vehicleId) === String(vehicleId)
    );

    const vehicleType = selectedVehicle?.vehicleType;

    const [condition, setCondition] = useState("");
    const [damageMarks, setDamageMarks] = useState([]);
    const [deliveryDate, setDeliveryDate] = useState("");

    const [customerSearch, setCustomerSearch] = useState("");
    const [vehicleSearch, setVehicleSearch] = useState("");
    const [serviceSearch, setServiceSearch] = useState("");
    const [partSearch, setPartSearch] = useState("");

    const [showCustomerOptions, setShowCustomerOptions] = useState(false);
    const [showVehicleOptions, setShowVehicleOptions] = useState(false);
    const [showServiceOptions, setShowServiceOptions] = useState(false);
    const [showPartOptions, setShowPartOptions] = useState(false);

    const customerDropdownRef = useRef(null);
    const vehicleDropdownRef = useRef(null);

    const [selectedServices, setSelectedServices] = useState([]);
    const [selectedParts, setSelectedParts] = useState([]);

    const [fuelMethod, setFuelMethod] = useState("");
    const [fuelLevel, setFuelLevel] = useState("");
    const [meterStatus, setMeterStatus] = useState("");
    const [reserveStatus, setReserveStatus] = useState("");

    const fuelPhotoInputRef = useRef(null);
    const [fuelPhoto, setFuelPhoto] = useState(null);
    const [fuelPhotoPreview, setFuelPhotoPreview] = useState("");

    const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);

    const isEdit = Boolean(jobCardId);

    /* ---------- Load dropdown data and existing Job Card ---------- */

    useEffect(() => {
        if (!isOpen) return;

        dispatch(fetchAllCustomers());
        dispatch(fetchAllVehicles());
        dispatch(fetchAllServices());
        dispatch(fetchAllParts());

        if (!jobCardId) return;

        let cancelled = false;

        const loadJobCard = async () => {
            try {
                dispatch(clearSelectedJobCard());

                await dispatch(fetchJobCardById(jobCardId)).unwrap();

                if (!cancelled) {
                    await dispatch(
                        getFuelReadingByJobCardId(jobCardId)
                    ).unwrap();
                }
            } catch (error) {
                if (!cancelled) {
                    toast.error(
                        error?.message ||
                            error ||
                            "Failed to load Job Card details."
                    );
                }
            }
        };

        loadJobCard();

        return () => {
            cancelled = true;
        };
    }, [dispatch, isOpen, jobCardId]);

    /* ---------- Reset or hydrate form ---------- */

    useEffect(() => {
        if (!isOpen) return;

        setCurrentStep(jobCardId ? 2 : 1);

        if (jobCardId) return;

        setCustomerId("");
        setVehicleId("");
        setCondition("");
        setDamageMarks([]);
        setDeliveryDate("");

        setCustomerSearch("");
        setVehicleSearch("");
        setServiceSearch("");
        setPartSearch("");

        setShowCustomerOptions(false);
        setShowVehicleOptions(false);
        setShowServiceOptions(false);
        setShowPartOptions(false);

        setSelectedServices([]);
        setSelectedParts([]);

        setFuelMethod("");
        setFuelLevel("");
        setMeterStatus("");
        setReserveStatus("");

        setFuelPhoto(null);
        setFuelPhotoPreview("");

        if (fuelPhotoInputRef.current) {
            fuelPhotoInputRef.current.value = "";
        }
    }, [isOpen, jobCardId]);

    /* ---------- Hydrate existing Job Card ---------- */

    useEffect(() => {
        if (!isOpen || !jobCardId || !selectedJobCard) return;

        setCondition(
            selectedJobCard.conditionNotes ??
                selectedJobCard.condition ??
                ""
        );

        setDamageMarks(selectedJobCard.damageMarks ?? []);

        setDeliveryDate(
            formatDateForInput(selectedJobCard.deliveryDate)
        );

        const existingVehicleId =
            selectedJobCard.vehicleId ??
            selectedJobCard.vehicle?.id ??
            selectedJobCard.vehicle?.vehicleId;

        const vehicle = vehicles.find(
            (item) =>
                String(item.id ?? item.vehicleId) ===
                String(existingVehicleId)
        );

        const linkedCustomerId =
            selectedJobCard.customerId ??
            selectedJobCard.customer?.id ??
            vehicle?.customerId ??
            vehicle?.customer?.id;

        const customer = customers.find(
            (item) =>
                String(item.id ?? item.customerId) ===
                String(linkedCustomerId)
        );

        if (existingVehicleId != null) {
            setVehicleId(existingVehicleId);
        }

        setVehicleSearch(
            selectedJobCard.vehicleNumber ??
                selectedJobCard.vehicle?.vehicleNumber ??
                (vehicle ? getVehicleNumber(vehicle) : "")
        );

        if (linkedCustomerId != null) {
            setCustomerId(linkedCustomerId);
        }

        setCustomerSearch(
            selectedJobCard.customerName ??
                selectedJobCard.customer?.name ??
                (customer ? getCustomerName(customer) : "")
        );

        setSelectedServices(
            (selectedJobCard.services || []).map((item) => ({
                itemId: item.id,
                serviceId: item.serviceId,
                serviceName: item.serviceName || "",
                defaultFee: Number(item.defaultFee || 0),
                labourFee: Number(
                    item.labourFee ?? item.defaultFee ?? 0
                ),
            }))
        );

        setSelectedParts(
            (selectedJobCard.parts || []).map((item) => ({
                itemId: item.id,
                partId: item.partId,
                partName: item.partName || "",
                quantity: Number(item.quantity || 1),
                price: Number(item.price || 0),
                priceUsed: Number(item.priceUsed ?? item.price ?? 0),
            }))
        );

        /* Hydrate separately fetched fuel reading */
        const reading = getFuelReadingRecord(
            selectedJobCard.fuelReadings
        );

        if (reading) {
            const method =
                reading.fuelMethod ??
                reading.recordingMethod ??
                reading.method ??
                "";

            const level =
                reading.fuelLevel ??
                reading.fuelLevelPercentage ??
                reading.fuelPercentage ??
                reading.estimatedFuelLevel;

            setFuelMethod(method);
            setFuelLevel(
                level !== undefined && level !== null
                    ? String(level)
                    : ""
            );
            setMeterStatus(
                reading.meterStatus ??
                    reading.fuelMeterStatus ??
                    ""
            );
            setReserveStatus(
                reading.reserveStatus ??
                    reading.fuelReserveStatus ??
                    ""
            );
        }
    }, [
        isOpen,
        jobCardId,
        selectedJobCard,
        vehicles,
        customers,
    ]);

    /* ---------- Fuel photo preview ---------- */

    useEffect(() => {
        if (!fuelPhoto) {
            setFuelPhotoPreview("");
            return;
        }

        const previewUrl = URL.createObjectURL(fuelPhoto);
        setFuelPhotoPreview(previewUrl);

        return () => URL.revokeObjectURL(previewUrl);
    }, [fuelPhoto]);

    const handleAnalyzeFuelImage = async (event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            toast.error("Please select a valid image.");
            event.target.value = "";
            return;
        }

        setFuelPhoto(file);
        setIsAnalyzingImage(true);

        try {
            const result = await dispatch(
                analyzeFuelImage(file)
            ).unwrap();

            const estimatedFuelLevel = result?.estimatedFuelLevel;

            if (
                estimatedFuelLevel !== undefined &&
                estimatedFuelLevel !== null
            ) {
                setFuelLevel(String(estimatedFuelLevel));
                toast.success(
                    `Estimated fuel level: ${estimatedFuelLevel}%`
                );
            } else {
                toast.info(
                    "Could not estimate fuel level. Please adjust it manually."
                );
            }
        } catch (error) {
            toast.error(
                error?.message ||
                    error ||
                    "Failed to analyze fuel image."
            );
        } finally {
            setIsAnalyzingImage(false);
        }
    };

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                customerDropdownRef.current &&
                !customerDropdownRef.current.contains(event.target)
            ) {
                setShowCustomerOptions(false);
            }

            if (
                vehicleDropdownRef.current &&
                !vehicleDropdownRef.current.contains(event.target)
            ) {
                setShowVehicleOptions(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    /* ---------- Search results ---------- */

    const filteredCustomers = useMemo(() => {
        const value = customerSearch.trim().toLowerCase();

        if (!value) return customers.slice(0, 10);

        return customers
            .filter((item) =>
                getCustomerName(item).toLowerCase().includes(value)
            )
            .slice(0, 10);
    }, [customers, customerSearch]);

    const filteredVehicles = useMemo(() => {
        if (!customerId) return [];

        const search = vehicleSearch.trim().toLowerCase();

        return vehicles
            .filter((vehicle) => {
                const belongsToCustomer =
                    String(
                        vehicle.customerId ?? vehicle.customer?.id
                    ) === String(customerId);

                const matchesSearch = getVehicleNumber(vehicle)
                    .toLowerCase()
                    .includes(search);

                return belongsToCustomer && matchesSearch;
            })
            .slice(0, 10);
    }, [vehicles, vehicleSearch, customerId]);

    const filteredServices = useMemo(() => {
        const value = serviceSearch.trim().toLowerCase();

        if (!value) return services.slice(0, 10);

        return services
            .filter((item) =>
                getServiceName(item).toLowerCase().includes(value)
            )
            .slice(0, 10);
    }, [services, serviceSearch]);

    const filteredParts = useMemo(() => {
        const value = partSearch.trim().toLowerCase();

        if (!value) return parts.slice(0, 10);

        return parts
            .filter((item) =>
                getPartName(item).toLowerCase().includes(value)
            )
            .slice(0, 10);
    }, [parts, partSearch]);

    /* ---------- Totals ---------- */

    const serviceTotal = selectedServices.reduce(
        (total, item) => total + Number(item.labourFee || 0),
        0
    );

    const partsTotal = selectedParts.reduce(
        (total, item) =>
            total +
            Number(item.quantity || 0) *
                Number(item.priceUsed || 0),
        0
    );

    const grandTotal = serviceTotal + partsTotal;

    /* ---------- Selection handlers ---------- */

    const selectCustomer = (customer) => {
        const id = customer.id ?? customer.customerId;

        setCustomerId(id);
        setCustomerSearch(getCustomerName(customer));

        setVehicleId("");
        setVehicleSearch("");

        setShowCustomerOptions(false);
        setShowVehicleOptions(false);
    };

    const selectVehicle = (vehicle) => {
        setVehicleId(vehicle.id ?? vehicle.vehicleId);
        setVehicleSearch(getVehicleNumber(vehicle));

        const linkedCustomerId =
            vehicle.customerId ?? vehicle.customer?.id;

        if (linkedCustomerId) {
            setCustomerId(linkedCustomerId);

            const customer = customers.find(
                (item) =>
                    String(item.id ?? item.customerId) ===
                    String(linkedCustomerId)
            );

            if (customer) {
                setCustomerSearch(getCustomerName(customer));
            }
        }

        setShowVehicleOptions(false);
    };

    const addService = (service) => {
        const serviceId = service.id ?? service.serviceId;
        const serviceName =
            service.serviceName ?? service.name ?? "";

        const serviceCharge = Number(
            service.serviceCharge ?? service.defaultFee ?? 0
        );

        if (
            selectedServices.some(
                (item) =>
                    String(item.serviceId) === String(serviceId)
            )
        ) {
            toast.info("Service already added.");
            return;
        }

        setSelectedServices((previous) => [
            ...previous,
            {
                itemId: null,
                serviceId,
                serviceName,
                defaultFee: serviceCharge,
                labourFee: serviceCharge,
            },
        ]);

        setServiceSearch("");
        setShowServiceOptions(false);
    };

    const addPart = (part) => {
        const partId = part.id ?? part.partId;
        const partName =
            part.partsName ?? part.partName ?? part.name ?? "";

        const price = Number(part.price ?? 0);

        if (
            selectedParts.some(
                (item) => String(item.partId) === String(partId)
            )
        ) {
            toast.info("Part already added.");
            return;
        }

        setSelectedParts((previous) => [
            ...previous,
            {
                itemId: null,
                partId,
                partName,
                quantity: 1,
                price,
                priceUsed: price,
            },
        ]);

        setPartSearch("");
        setShowPartOptions(false);
    };

    const updateServiceFee = (index, value) => {
        setSelectedServices((previous) =>
            previous.map((item, i) =>
                i === index
                    ? {
                          ...item,
                          labourFee: value === "" ? "" : Number(value),
                      }
                    : item
            )
        );
    };

    const updatePartQuantity = (index, value) => {
        setSelectedParts((previous) =>
            previous.map((item, i) =>
                i === index
                    ? {
                          ...item,
                          quantity: value === "" ? "" : Number(value),
                      }
                    : item
            )
        );
    };

    const updatePartPrice = (index, value) => {
        setSelectedParts((previous) =>
            previous.map((item, i) =>
                i === index
                    ? {
                          ...item,
                          priceUsed: value === "" ? "" : Number(value),
                      }
                    : item
            )
        );
    };

    const deleteService = async (index) => {
        const item = selectedServices[index];

        if (item.itemId) {
            try {
                await dispatch(
                    removeService(item.itemId)
                ).unwrap();
            } catch (error) {
                toast.error(error || "Failed to remove service.");
                return;
            }
        }

        setSelectedServices((previous) =>
            previous.filter((_, i) => i !== index)
        );
    };

    const deletePart = async (index) => {
        const item = selectedParts[index];

        if (item.itemId) {
            try {
                await dispatch(removePart(item.itemId)).unwrap();
            } catch (error) {
                toast.error(error || "Failed to remove part.");
                return;
            }
        }

        setSelectedParts((previous) =>
            previous.filter((_, i) => i !== index)
        );
    };

    /* ---------- Save services and parts ---------- */

    const saveServices = async (id) => {
        for (const service of selectedServices) {
            if (!service.itemId) {
                await dispatch(
                    addServiceToJobCard({
                        jobCardId: id,
                        data: {
                            serviceId: service.serviceId,
                            labourFee: Number(service.labourFee || 0),
                        },
                    })
                ).unwrap();
            } else {
                await dispatch(
                    updateLabourFee({
                        itemId: service.itemId,
                        labourFee: Number(service.labourFee || 0),
                    })
                ).unwrap();
            }
        }
    };

    const saveParts = async (id) => {
        for (const part of selectedParts) {
            if (!part.itemId) {
                await dispatch(
                    addPartToJobCard({
                        jobCardId: id,
                        data: {
                            partId: part.partId,
                            quantity: Number(part.quantity || 1),
                            priceUsed: Number(part.priceUsed || 0),
                        },
                    })
                ).unwrap();
            } else {
                await dispatch(
                    updatePriceUsed({
                        itemId: part.itemId,
                        priceUsed: Number(part.priceUsed || 0),
                    })
                ).unwrap();
            }
        }
    };

    /* ---------- Fuel payload for new Job Cards ---------- */

    const fuelReadingPayload = useMemo(() => {
        if (!fuelMethod) return null;

        return {
            fuelMethod,
            fuelLevel:
                fuelLevel === "" ? null : Number(fuelLevel),
            meterStatus: meterStatus || null,
            reserveStatus: reserveStatus || null,
        };
    }, [fuelMethod, fuelLevel, meterStatus, reserveStatus]);

    /* ---------- Step validation ---------- */

    const validateStep = (step) => {
        if (step === 1) {
            if (isEdit) return true;

            if (!customerId) {
                toast.error("Please select a customer.");
                return false;
            }

            if (!vehicleId) {
                toast.error("Please select a vehicle.");
                return false;
            }

            return true;
        }

        if (step === 2) {
            if (!isEdit) {
                if (!fuelMethod) {
                    toast.error(
                        "Please select a fuel recording method."
                    );
                    return false;
                }

                if (fuelMethod === "METER") {
                    if (!meterStatus) {
                        toast.error("Please select meter status.");
                        return false;
                    }

                    if (
                        (meterStatus === "WORKING" ||
                            meterStatus === "FAULTY") &&
                        (fuelLevel === "" ||
                            Number(fuelLevel) < 0 ||
                            Number(fuelLevel) > 100)
                    ) {
                        toast.error(
                            "Please enter a valid fuel level between 0 and 100."
                        );
                        return false;
                    }
                }

                if (
                    fuelMethod === "RESERVE" &&
                    !reserveStatus
                ) {
                    toast.error("Please select reserve status.");
                    return false;
                }
            }

            return true;
        }

        return true;
    };

    const goToNextStep = () => {
        if (!validateStep(currentStep)) return;

        setCurrentStep((step) =>
            Math.min(step + 1, WIZARD_STEPS.length)
        );
    };

    const goToPreviousStep = () => {
        setCurrentStep((step) => Math.max(step - 1, 1));
    };

    /* ---------- Final submit ---------- */

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (currentStep !== WIZARD_STEPS.length) return;

        if (!isEdit && (!validateStep(1) || !validateStep(2))) {
            setCurrentStep(!customerId || !vehicleId ? 1 : 2);
            return;
        }

        try {
            let id = jobCardId;

            if (!isEdit) {
                const payload = {
                    vehicleId: Number(vehicleId),
                    condition: condition.trim(),
                    deliveryDate: deliveryDate || null,
                    damageMarks,
                };

                const result = await dispatch(
                    createJobCard(payload)
                ).unwrap();

                id = result?.id ?? result?.jobCardId;

                if (!id) {
                    throw new Error(
                        "Created job card ID was not returned."
                    );
                }

                if (fuelReadingPayload) {
                    await dispatch(
                        saveFuelInReading({
                            jobCardId: id,
                            data: fuelReadingPayload,
                        })
                    ).unwrap();
                }
            }

            // Edit mode updates only services and parts.
            await saveServices(id);
            await saveParts(id);

            toast.success(
                isEdit
                    ? "Job Card updated successfully."
                    : "Job Card created successfully."
            );

            onClose();
        } catch (error) {
            toast.error(
                error?.message ||
                    error ||
                    "Failed to save job card."
            );
        }
    };

    if (!isOpen) return null;

    /* ---------- Loading state ---------- */

    if (isEdit && isLoadingSelectedJobCard) {
        return (
            <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4">
                <div className="w-full rounded-t-3xl bg-white p-10 text-center text-gray-500 sm:max-w-2xl sm:rounded-3xl">
                    Loading job card...
                </div>
            </div>
        );
    }

    /* ---------- Display values ---------- */

    const displayFuelMethod =
        fuelMethod === "METER"
            ? "Meter"
            : fuelMethod === "RESERVE"
              ? "Reserve"
              : fuelMethod || "-";

    /* ---------- Render ---------- */

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-3">
            <div className="flex max-h-[95dvh] w-full min-w-0 flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-w-3xl sm:rounded-3xl">

                {/* Modal header */}
                <div className="flex shrink-0 items-center justify-between border-b px-4 py-3 sm:px-6">
                    <div className="min-w-0">
                        <h2 className="text-lg font-bold text-gray-900 sm:text-xl">
                            {isEdit ? "Edit Job Card" : "Create Job Card"}
                        </h2>

                        <p className="text-xs text-gray-500 sm:text-sm">
                            {isEdit
                                ? "Update services and parts"
                                : "Complete the steps to create a job card"}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-2xl leading-none text-gray-500 hover:bg-gray-200"
                    >
                        ×
                    </button>
                </div>

                <StepIndicator currentStep={currentStep} />

                <form
                    onSubmit={handleSubmit}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">

                        {/* STEP 1 — CUSTOMER & VEHICLE */}
                        {currentStep === 1 && (
                            <div className="space-y-5">
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900">
                                        Customer & Vehicle
                                    </h3>
                                    <p className="mt-1 text-sm text-gray-500">
                                        {isEdit
                                            ? "Saved customer and vehicle details."
                                            : "Select the customer and the vehicle being received."}
                                    </p>
                                </div>

                                <div
                                    className="relative"
                                    ref={customerDropdownRef}
                                >
                                    <label className={labelClass}>
                                        Customer
                                    </label>

                                    <input
                                        type="text"
                                        value={customerSearch}
                                        readOnly={isEdit}
                                        onChange={(e) => {
                                            setCustomerSearch(e.target.value);
                                            setCustomerId("");
                                            setVehicleId("");
                                            setVehicleSearch("");
                                            setShowVehicleOptions(false);
                                            setShowCustomerOptions(
                                                e.target.value.trim().length > 0
                                            );
                                        }}
                                        onFocus={() => {
                                            if (
                                                !isEdit &&
                                                customerSearch.trim().length > 0 &&
                                                !customerId
                                            ) {
                                                setShowCustomerOptions(true);
                                            }
                                        }}
                                        placeholder="Search customer"
                                        className={inputClass}
                                        autoComplete="off"
                                    />

                                    {!isEdit &&
                                        showCustomerOptions &&
                                        !customerId && (
                                            <div className={dropdownClass}>
                                                {filteredCustomers.length === 0 ? (
                                                    <p className="p-4 text-sm text-gray-500">
                                                        No customers found.
                                                    </p>
                                                ) : (
                                                    filteredCustomers.map(
                                                        (customer) => (
                                                            <button
                                                                key={
                                                                    customer.id ??
                                                                    customer.customerId
                                                                }
                                                                type="button"
                                                                onClick={() =>
                                                                    selectCustomer(customer)
                                                                }
                                                                className={optionClass}
                                                            >
                                                                {getCustomerName(
                                                                    customer
                                                                )}
                                                            </button>
                                                        )
                                                    )
                                                )}
                                            </div>
                                        )}
                                </div>

                                <div
                                    className="relative"
                                    ref={vehicleDropdownRef}
                                >
                                    <label className={labelClass}>
                                        Vehicle
                                    </label>

                                    <input
                                        type="text"
                                        value={vehicleSearch}
                                        readOnly={isEdit}
                                        onChange={(e) => {
                                            setVehicleSearch(e.target.value);
                                            setVehicleId("");
                                            setShowVehicleOptions(
                                                Boolean(customerId) &&
                                                    e.target.value.trim().length > 0
                                            );
                                        }}
                                        onFocus={() => {
                                            if (
                                                !isEdit &&
                                                customerId &&
                                                vehicleSearch.trim().length > 0 &&
                                                !vehicleId
                                            ) {
                                                setShowVehicleOptions(true);
                                            }
                                        }}
                                        placeholder="Vehicle registration number"
                                        disabled={!isEdit && !customerId}
                                        className={inputClass}
                                        autoComplete="off"
                                    />

                                    {!isEdit &&
                                        showVehicleOptions &&
                                        customerId &&
                                        !vehicleId && (
                                            <div className={dropdownClass}>
                                                {filteredVehicles.length === 0 ? (
                                                    <p className="p-4 text-sm text-gray-500">
                                                        No vehicles found.
                                                    </p>
                                                ) : (
                                                    filteredVehicles.map(
                                                        (vehicle) => (
                                                            <button
                                                                key={
                                                                    vehicle.id ??
                                                                    vehicle.vehicleId
                                                                }
                                                                type="button"
                                                                onClick={() =>
                                                                    selectVehicle(vehicle)
                                                                }
                                                                className={optionClass}
                                                            >
                                                                {getVehicleNumber(
                                                                    vehicle
                                                                )}
                                                            </button>
                                                        )
                                                    )
                                                )}
                                            </div>
                                        )}
                                </div>

                                {selectedVehicle && (
                                    <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                                        <p className="text-xs font-medium uppercase tracking-wide text-blue-600">
                                            Selected vehicle
                                        </p>

                                        <p className="mt-1 font-semibold text-gray-900">
                                            {getVehicleNumber(selectedVehicle)}
                                        </p>

                                        <p className="mt-1 text-sm text-gray-600">
                                            Type: {vehicleType || "Not specified"}
                                        </p>
                                    </div>
                                )}

                                <div>
                                    <label className={labelClass}>
                                        Expected Delivery Date
                                    </label>

                                    <input
                                        type="date"
                                        value={deliveryDate}
                                        readOnly={isEdit}
                                        onChange={(event) =>
                                            setDeliveryDate(event.target.value)
                                        }
                                        className={inputClass}
                                    />
                                </div>
                            </div>
                        )}

                        {/* STEP 2 — INSPECTION & FUEL */}
                        {currentStep === 2 && (
                            <div className="space-y-6">
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900">
                                        Vehicle Inspection & Fuel
                                    </h3>
                                    <p className="mt-1 text-sm text-gray-500">
                                        {isEdit
                                            ? "Previously saved inspection and intake fuel details."
                                            : "Record the vehicle's condition and intake fuel reading."}
                                    </p>
                                </div>

                                <div>
                                    <label className={labelClass}>
                                        Condition Notes
                                    </label>

                                    <textarea
                                        value={condition}
                                        readOnly={isEdit}
                                        onChange={(event) =>
                                            setCondition(event.target.value)
                                        }
                                        rows={4}
                                        placeholder="Describe the vehicle's condition. You can also select damaged parts below."
                                        className={inputClass}
                                    />
                                </div>

                                {vehicleType ? (
                                    <div
                                        className={
                                            isEdit ? "pointer-events-none" : ""
                                        }
                                    >
                                        <VehicleDamageInspection
                                            vehicleType={vehicleType}
                                            condition={condition}
                                            setCondition={setCondition}
                                            damageMarks={damageMarks}
                                            setDamageMarks={setDamageMarks}
                                        />
                                    </div>
                                ) : (
                                    <div className="rounded-xl border border-dashed border-gray-300 p-4 text-sm text-gray-500">
                                        {isEdit
                                            ? "Vehicle details are unavailable, so the inspection model cannot be displayed."
                                            : "Select a vehicle in Step 1 to load its damage inspection."}
                                    </div>
                                )}

                                {/* Fuel reading: editable on create, read-only on edit */}
                                <div className="space-y-4 border-t pt-5">
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900">
                                            Fuel Reading
                                        </h3>
                                        <p className="mt-1 text-sm text-gray-500">
                                            {isEdit
                                                ? "Saved fuel reading at vehicle intake."
                                                : "Record the fuel level when the vehicle is received."}
                                        </p>
                                    </div>

                                    <div>
                                        <label className={labelClass}>
                                            Recording Method
                                        </label>

                                        <select
                                            value={fuelMethod}
                                            disabled={isEdit}
                                            onChange={(event) => {
                                                setFuelMethod(event.target.value);
                                                setMeterStatus("");
                                                setFuelLevel("");
                                                setReserveStatus("");
                                                setFuelPhoto(null);

                                                if (fuelPhotoInputRef.current) {
                                                    fuelPhotoInputRef.current.value = "";
                                                }
                                            }}
                                            className={inputClass}
                                        >
                                            <option value="">
                                                {isEdit
                                                    ? "No saved method"
                                                    : "Select method"}
                                            </option>
                                            <option value="METER">
                                                Meter
                                            </option>
                                            <option value="RESERVE">
                                                Reserve
                                            </option>
                                        </select>
                                    </div>

                                    {fuelMethod === "METER" && (
                                        <div>
                                            <label className={labelClass}>
                                                Meter Status
                                            </label>

                                            <select
                                                value={meterStatus}
                                                disabled={isEdit}
                                                onChange={(event) => {
                                                    setMeterStatus(event.target.value);
                                                    setFuelLevel("");
                                                    setFuelPhoto(null);

                                                    if (fuelPhotoInputRef.current) {
                                                        fuelPhotoInputRef.current.value = "";
                                                    }
                                                }}
                                                className={inputClass}
                                            >
                                                <option value="">
                                                    Select meter status
                                                </option>
                                                <option value="WORKING">
                                                    Working
                                                </option>
                                                <option value="FAULTY">
                                                    Faulty
                                                </option>
                                                <option value="UNAVAILABLE">
                                                    Unavailable
                                                </option>
                                                <option value="NOT_APPLICABLE">
                                                    Not applicable
                                                </option>
                                            </select>
                                        </div>
                                    )}

                                    {fuelMethod === "METER" &&
                                        (meterStatus === "WORKING" ||
                                            meterStatus === "FAULTY") && (
                                            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                                    <label className="text-sm font-semibold text-gray-700">
                                                        Fuel Level
                                                    </label>

                                                    <span className="text-xs text-gray-500">
                                                        {meterStatus === "WORKING"
                                                            ? "Meter reading"
                                                            : "Visual estimate"}
                                                    </span>
                                                </div>

                                                <FuelGauge
                                                    value={fuelLevel}
                                                    onChange={setFuelLevel}
                                                    readOnly={isEdit}
                                                />

                                                {!isEdit &&
                                                    meterStatus === "WORKING" && (
                                                        <div className="mt-4">
                                                            <input
                                                                ref={fuelPhotoInputRef}
                                                                type="file"
                                                                accept="image/*"
                                                                capture="environment"
                                                                className="hidden"
                                                                onChange={
                                                                    handleAnalyzeFuelImage
                                                                }
                                                            />

                                                            <button
                                                                type="button"
                                                                disabled={isAnalyzingImage}
                                                                onClick={() =>
                                                                    fuelPhotoInputRef.current?.click()
                                                                }
                                                                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm font-medium text-blue-600 disabled:opacity-50"
                                                            >
                                                                <span>📷</span>
                                                                {isAnalyzingImage
                                                                    ? "Analyzing Image..."
                                                                    : fuelPhoto
                                                                      ? "Change Dashboard Photo"
                                                                      : "Capture Dashboard Photo"}
                                                            </button>

                                                            {fuelPhotoPreview && (
                                                                <div className="mt-3 rounded-xl border bg-white p-3">
                                                                    <p className="mb-2 text-sm font-medium text-gray-700">
                                                                        Dashboard Photo
                                                                    </p>

                                                                    <img
                                                                        src={fuelPhotoPreview}
                                                                        alt="Dashboard fuel gauge preview"
                                                                        className="max-h-48 w-full rounded-lg object-contain"
                                                                    />

                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setFuelPhoto(null);

                                                                            if (fuelPhotoInputRef.current) {
                                                                                fuelPhotoInputRef.current.value = "";
                                                                            }
                                                                        }}
                                                                        className="mt-3 min-h-11 w-full rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600"
                                                                    >
                                                                        Remove Photo
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                            </div>
                                        )}

                                    {fuelMethod === "RESERVE" && (
                                        <div>
                                            <label className={labelClass}>
                                                Reserve Status
                                            </label>

                                            <select
                                                value={reserveStatus}
                                                disabled={isEdit}
                                                onChange={(event) =>
                                                    setReserveStatus(event.target.value)
                                                }
                                                className={inputClass}
                                            >
                                                <option value="">
                                                    Select reserve status
                                                </option>
                                                <option value="IN_RESERVE">
                                                    ON
                                                </option>
                                                <option value="NOT_IN_RESERVE">
                                                    OFF
                                                </option>
                                            </select>
                                        </div>
                                    )}

                                    {isEdit && !fuelMethod && (
                                        <p className="rounded-xl border border-dashed border-gray-300 p-3 text-sm text-gray-500">
                                            No saved fuel reading was returned for this Job Card.
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* STEP 3 — SERVICES & PARTS */}
                        {currentStep === 3 && (
                            <div className="space-y-6">
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900">
                                        Services & Parts
                                    </h3>
                                    <p className="mt-1 text-sm text-gray-500">
                                        Add the required work and parts for this Job Card.
                                    </p>
                                </div>

                                {/* Services */}
                                <section>
                                    <div className="mb-2 flex items-center justify-between">
                                        <label className="text-sm font-semibold text-gray-800">
                                            Services
                                        </label>

                                        <span className="text-sm font-semibold text-gray-700">
                                            ₹{serviceTotal.toFixed(2)}
                                        </span>
                                    </div>

                                    <div className="relative">
                                        <input
                                            type="text"
                                            value={serviceSearch}
                                            onChange={(event) => {
                                                const value = event.target.value;
                                                setServiceSearch(value);
                                                setShowServiceOptions(
                                                    value.trim().length > 0
                                                );
                                            }}
                                            onFocus={() => {
                                                if (serviceSearch.trim()) {
                                                    setShowServiceOptions(true);
                                                }
                                            }}
                                            placeholder="Search service"
                                            className={inputClass}
                                            autoComplete="off"
                                        />

                                        {showServiceOptions && (
                                            <div className={dropdownClass}>
                                                {filteredServices.length === 0 ? (
                                                    <p className="p-4 text-sm text-gray-500">
                                                        No services found.
                                                    </p>
                                                ) : (
                                                    filteredServices.map((service) => (
                                                        <button
                                                            key={
                                                                service.id ??
                                                                service.serviceId
                                                            }
                                                            type="button"
                                                            onClick={() =>
                                                                addService(service)
                                                            }
                                                            className={optionClass}
                                                        >
                                                            <span>
                                                                {getServiceName(service)}
                                                            </span>

                                                            <span className="shrink-0 text-gray-500">
                                                                ₹
                                                                {getServiceCharge(
                                                                    service
                                                                ).toFixed(2)}
                                                            </span>
                                                        </button>
                                                    ))
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    <div className="mt-3 space-y-3">
                                        {selectedServices.map((service, index) => (
                                            <div
                                                key={
                                                    service.itemId ??
                                                    `service-${service.serviceId}-${index}`
                                                }
                                                className="rounded-xl border border-gray-200 p-3"
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <p className="font-medium text-gray-800">
                                                            {service.serviceName}
                                                        </p>

                                                        <p className="text-xs text-gray-400">
                                                            Default: ₹
                                                            {Number(
                                                                service.defaultFee || 0
                                                            ).toFixed(2)}
                                                        </p>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            deleteService(index)
                                                        }
                                                        aria-label="Remove service"
                                                        className={removeBtnClass}
                                                    >
                                                        ×
                                                    </button>
                                                </div>

                                                <label className="mt-3 block text-xs text-gray-500">
                                                    Labour fee (₹)
                                                </label>

                                                <input
                                                    type="number"
                                                    inputMode="decimal"
                                                    min="0"
                                                    step="0.01"
                                                    value={service.labourFee}
                                                    onChange={(event) =>
                                                        updateServiceFee(
                                                            index,
                                                            event.target.value
                                                        )
                                                    }
                                                    className={`${inputClass} mt-1`}
                                                />
                                            </div>
                                        ))}

                                        {selectedServices.length === 0 && (
                                            <p className="rounded-xl border border-dashed p-4 text-sm text-gray-400">
                                                No services added yet.
                                            </p>
                                        )}
                                    </div>
                                </section>

                                {/* Parts */}
                                <section className="border-t pt-5">
                                    <div className="mb-2 flex items-center justify-between">
                                        <label className="text-sm font-semibold text-gray-800">
                                            Parts
                                        </label>

                                        <span className="text-sm font-semibold text-gray-700">
                                            ₹{partsTotal.toFixed(2)}
                                        </span>
                                    </div>

                                    <div className="relative">
                                        <input
                                            type="text"
                                            value={partSearch}
                                            onChange={(event) => {
                                                const value = event.target.value;
                                                setPartSearch(value);
                                                setShowPartOptions(
                                                    value.trim().length > 0
                                                );
                                            }}
                                            onFocus={() => {
                                                if (partSearch.trim()) {
                                                    setShowPartOptions(true);
                                                }
                                            }}
                                            placeholder="Search parts"
                                            className={inputClass}
                                            autoComplete="off"
                                        />

                                        {showPartOptions && (
                                            <div className={dropdownClass}>
                                                {filteredParts.length === 0 ? (
                                                    <p className="p-4 text-sm text-gray-500">
                                                        No parts found.
                                                    </p>
                                                ) : (
                                                    filteredParts.map((part) => (
                                                        <button
                                                            key={
                                                                part.id ??
                                                                part.partId
                                                            }
                                                            type="button"
                                                            onClick={() =>
                                                                addPart(part)
                                                            }
                                                            className={optionClass}
                                                        >
                                                            <span>
                                                                {getPartName(part)}
                                                            </span>

                                                            <span className="shrink-0 text-gray-500">
                                                                ₹
                                                                {getPartPrice(
                                                                    part
                                                                ).toFixed(2)}
                                                            </span>
                                                        </button>
                                                    ))
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    <div className="mt-3 space-y-3">
                                        {selectedParts.map((part, index) => (
                                            <div
                                                key={
                                                    part.itemId ??
                                                    `part-${part.partId}-${index}`
                                                }
                                                className="rounded-xl border border-gray-200 p-3"
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <p className="font-medium text-gray-800">
                                                            {part.partName}
                                                        </p>

                                                        <p className="text-xs text-gray-400">
                                                            Price: ₹
                                                            {Number(
                                                                part.price || 0
                                                            ).toFixed(2)}
                                                        </p>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            deletePart(index)
                                                        }
                                                        aria-label="Remove part"
                                                        className={removeBtnClass}
                                                    >
                                                        ×
                                                    </button>
                                                </div>

                                                <div className="mt-3 grid grid-cols-2 gap-3">
                                                    <div className="min-w-0">
                                                        <label className="block text-xs text-gray-500">
                                                            Quantity
                                                        </label>

                                                        <input
                                                            type="number"
                                                            inputMode="numeric"
                                                            min="1"
                                                            step="1"
                                                            value={part.quantity}
                                                            onChange={(event) =>
                                                                updatePartQuantity(
                                                                    index,
                                                                    event.target.value
                                                                )
                                                            }
                                                            className={`${inputClass} mt-1`}
                                                        />
                                                    </div>

                                                    <div className="min-w-0">
                                                        <label className="block text-xs text-gray-500">
                                                            Price used (₹)
                                                        </label>

                                                        <input
                                                            type="number"
                                                            inputMode="decimal"
                                                            min="0"
                                                            step="0.01"
                                                            value={part.priceUsed}
                                                            onChange={(event) =>
                                                                updatePartPrice(
                                                                    index,
                                                                    event.target.value
                                                                )
                                                            }
                                                            className={`${inputClass} mt-1`}
                                                        />
                                                    </div>
                                                </div>

                                                <p className="mt-2 text-right text-sm font-semibold text-gray-700">
                                                    Line total: ₹
                                                    {(
                                                        Number(part.quantity || 0) *
                                                        Number(part.priceUsed || 0)
                                                    ).toFixed(2)}
                                                </p>
                                            </div>
                                        ))}

                                        {selectedParts.length === 0 && (
                                            <p className="rounded-xl border border-dashed p-4 text-sm text-gray-400">
                                                No parts added yet.
                                            </p>
                                        )}
                                    </div>
                                </section>

                                {/* Totals */}
                                <div className="rounded-xl bg-gray-50 p-4">
                                    <div className="flex justify-between py-1 text-sm">
                                        <span className="text-gray-600">
                                            Service Total
                                        </span>
                                        <span className="font-medium">
                                            ₹{serviceTotal.toFixed(2)}
                                        </span>
                                    </div>

                                    <div className="flex justify-between py-1 text-sm">
                                        <span className="text-gray-600">
                                            Parts Total
                                        </span>
                                        <span className="font-medium">
                                            ₹{partsTotal.toFixed(2)}
                                        </span>
                                    </div>

                                    <div className="mt-2 flex justify-between border-t pt-3 text-lg font-bold">
                                        <span>Grand Total</span>
                                        <span className="text-blue-600">
                                            ₹{grandTotal.toFixed(2)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* STEP 4 — REVIEW */}
                        {currentStep === 4 && (
                            <div className="space-y-5">
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900">
                                        Review Job Card
                                    </h3>
                                    <p className="mt-1 text-sm text-gray-500">
                                        Check the information below before submitting.
                                    </p>
                                </div>

                                {/* Customer and vehicle */}
                                <section className="rounded-xl border border-gray-200 p-4">
                                    <div className="mb-3 flex items-center justify-between">
                                        <h4 className="font-semibold text-gray-800">
                                            Customer & Vehicle
                                        </h4>

                                        {!isEdit && (
                                            <button
                                                type="button"
                                                onClick={() => setCurrentStep(1)}
                                                className="text-sm font-medium text-blue-600"
                                            >
                                                Edit
                                            </button>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div>
                                            <p className="text-xs text-gray-500">
                                                Customer
                                            </p>
                                            <p className="mt-1 wrap-break-word text-sm font-medium text-gray-800">
                                                {customerSearch || "-"}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-xs text-gray-500">
                                                Vehicle
                                            </p>
                                            <p className="mt-1 wrap-break-word text-sm font-medium text-gray-800">
                                                {vehicleSearch || "-"}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-xs text-gray-500">
                                                Vehicle Type
                                            </p>
                                            <p className="mt-1 text-sm font-medium text-gray-800">
                                                {vehicleType || "-"}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-xs text-gray-500">
                                                Delivery Date
                                            </p>
                                            <p className="mt-1 text-sm font-medium text-gray-800">
                                                {deliveryDate || "-"}
                                            </p>
                                        </div>
                                    </div>
                                </section>

                                {/* Inspection */}
                                <section className="rounded-xl border border-gray-200 p-4">
                                    <div className="mb-3 flex items-center justify-between">
                                        <h4 className="font-semibold text-gray-800">
                                            Condition Notes
                                        </h4>

                                        {!isEdit && (
                                            <button
                                                type="button"
                                                onClick={() => setCurrentStep(2)}
                                                className="text-sm font-medium text-blue-600"
                                            >
                                                Edit
                                            </button>
                                        )}
                                    </div>

                                    <p className="whitespace-pre-wrap wrap-break-word text-sm text-gray-700">
                                        {condition ||
                                            "No condition notes entered."}
                                    </p>

                                    <p className="mt-3 text-xs text-gray-500">
                                        Saved damage marks: {damageMarks.length}
                                    </p>
                                </section>

                                {/* Fuel */}
                                <section className="rounded-xl border border-gray-200 p-4">
                                    <div className="mb-3 flex items-center justify-between">
                                        <h4 className="font-semibold text-gray-800">
                                            Fuel Reading
                                        </h4>

                                        {!isEdit && (
                                            <button
                                                type="button"
                                                onClick={() => setCurrentStep(2)}
                                                className="text-sm font-medium text-blue-600"
                                            >
                                                Edit
                                            </button>
                                        )}
                                    </div>

                                    <div className="space-y-2 text-sm">
                                        <p>
                                            <span className="text-gray-500">
                                                Method:{" "}
                                            </span>
                                            <span className="font-medium text-gray-800">
                                                {displayFuelMethod}
                                            </span>
                                        </p>

                                        {fuelMethod === "METER" && (
                                            <>
                                                <p>
                                                    <span className="text-gray-500">
                                                        Meter status:{" "}
                                                    </span>
                                                    <span className="font-medium text-gray-800">
                                                        {meterStatus || "-"}
                                                    </span>
                                                </p>

                                                {(meterStatus === "WORKING" ||
                                                    meterStatus === "FAULTY") && (
                                                    <p>
                                                        <span className="text-gray-500">
                                                            Fuel level:{" "}
                                                        </span>
                                                        <span className="font-medium text-gray-800">
                                                            {fuelLevel !== ""
                                                                ? `${fuelLevel}%`
                                                                : "-"}
                                                        </span>
                                                    </p>
                                                )}
                                            </>
                                        )}

                                        {fuelMethod === "RESERVE" && (
                                            <p>
                                                <span className="text-gray-500">
                                                    Reserve status:{" "}
                                                </span>
                                                <span className="font-medium text-gray-800">
                                                    {reserveStatus === "IN_RESERVE"
                                                        ? "ON"
                                                        : reserveStatus ===
                                                            "NOT_IN_RESERVE"
                                                          ? "OFF"
                                                          : "-"}
                                                </span>
                                            </p>
                                        )}

                                        {!fuelMethod && (
                                            <p className="text-gray-500">
                                                No fuel reading available.
                                            </p>
                                        )}
                                    </div>
                                </section>

                                {/* Services */}
                                <section className="rounded-xl border border-gray-200 p-4">
                                    <div className="mb-3 flex items-center justify-between">
                                        <h4 className="font-semibold text-gray-800">
                                            Services ({selectedServices.length})
                                        </h4>

                                        <button
                                            type="button"
                                            onClick={() => setCurrentStep(3)}
                                            className="text-sm font-medium text-blue-600"
                                        >
                                            Edit
                                        </button>
                                    </div>

                                    {selectedServices.length === 0 ? (
                                        <p className="text-sm text-gray-500">
                                            No services added.
                                        </p>
                                    ) : (
                                        <div className="space-y-2">
                                            {selectedServices.map(
                                                (service, index) => (
                                                    <div
                                                        key={`${service.serviceId}-${index}`}
                                                        className="flex items-start justify-between gap-3 text-sm"
                                                    >
                                                        <span className="min-w-0 wrap-break-word text-gray-700">
                                                            {service.serviceName}
                                                        </span>

                                                        <span className="shrink-0 font-medium text-gray-800">
                                                            ₹
                                                            {Number(
                                                                service.labourFee || 0
                                                            ).toFixed(2)}
                                                        </span>
                                                    </div>
                                                )
                                            )}
                                        </div>
                                    )}
                                </section>

                                {/* Parts */}
                                <section className="rounded-xl border border-gray-200 p-4">
                                    <div className="mb-3 flex items-center justify-between">
                                        <h4 className="font-semibold text-gray-800">
                                            Parts ({selectedParts.length})
                                        </h4>

                                        <button
                                            type="button"
                                            onClick={() => setCurrentStep(3)}
                                            className="text-sm font-medium text-blue-600"
                                        >
                                            Edit
                                        </button>
                                    </div>

                                    {selectedParts.length === 0 ? (
                                        <p className="text-sm text-gray-500">
                                            No parts added.
                                        </p>
                                    ) : (
                                        <div className="space-y-3">
                                            {selectedParts.map((part, index) => (
                                                <div
                                                    key={`${part.partId}-${index}`}
                                                    className="flex items-start justify-between gap-3 text-sm"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="wrap-break-word text-gray-700">
                                                            {part.partName}
                                                        </p>

                                                        <p className="text-xs text-gray-500">
                                                            {part.quantity} × ₹
                                                            {Number(
                                                                part.priceUsed || 0
                                                            ).toFixed(2)}
                                                        </p>
                                                    </div>

                                                    <span className="shrink-0 font-medium text-gray-800">
                                                        ₹
                                                        {(
                                                            Number(part.quantity || 0) *
                                                            Number(part.priceUsed || 0)
                                                        ).toFixed(2)}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </section>

                                {/* Final total */}
                                <div className="rounded-xl bg-blue-50 p-4">
                                    <div className="flex justify-between text-sm text-gray-700">
                                        <span>Service Total</span>
                                        <span>₹{serviceTotal.toFixed(2)}</span>
                                    </div>

                                    <div className="mt-2 flex justify-between text-sm text-gray-700">
                                        <span>Parts Total</span>
                                        <span>₹{partsTotal.toFixed(2)}</span>
                                    </div>

                                    <div className="mt-3 flex justify-between border-t border-blue-100 pt-3 text-lg font-bold text-gray-900">
                                        <span>Grand Total</span>
                                        <span className="text-blue-700">
                                            ₹{grandTotal.toFixed(2)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Sticky wizard footer */}
                    <div className="shrink-0 border-t bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
                        <div className="flex items-center gap-3">
                            {currentStep === 1 ? (
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="min-h-12 flex-1 rounded-xl border border-gray-200 px-4 py-3 font-medium text-gray-700"
                                >
                                    Cancel
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={goToPreviousStep}
                                    disabled={isSaving}
                                    className="min-h-12 flex-1 rounded-xl border border-gray-200 px-4 py-3 font-medium text-gray-700 disabled:opacity-50"
                                >
                                    Back
                                </button>
                            )}

                            {currentStep < WIZARD_STEPS.length ? (
                                <button
                                    key="continue-button"
                                    type="button"
                                    onClick={(event) => {
                                        event.preventDefault();
                                        goToNextStep();
                                    }}
                                    className="min-h-12 flex-1 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700"
                                >
                                    Continue
                                </button>
                            ) : (
                                <button
                                    key="submit-button"
                                    type="submit"
                                    disabled={isSaving}
                                    className="min-h-12 flex-1 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {isSaving
                                        ? "Saving..."
                                        : isEdit
                                          ? "Update Job Card"
                                          : "Create Job Card"}
                                </button>
                            )}
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default JobCardForm;
