import { useState, useMemo, useEffect } from 'react';
import { Truck, AlertTriangle, Package, Clock, Factory, Search, X, CheckCircle } from 'lucide-react';
// Assuming these are your local files. If they don't exist in this environment, 
// the app might show an error, but the Hook error will be gone.
import productData from './data/mock-product.json';
import productionData from './data/mock-production.json';

// --- Types ---

interface Product {
  id: string;
  name: string;
  stock: number;
  min_stock: number;
  max_stock: number;
  unit: string;
  piece_per_package: number;
  piece_per_tray: number;
  station: Record<string, number>;
  factory_id: number;
}

interface ProductionOrder {
  ID: number;
  product_id: string;
  factory_id: number;
  import_quantity: number; // จำนวนชิ้นทั้งหมด (Input)
  lost_quantity: number; // จำนวนเสีย
  export_quantity: number; // จำนวนผลิตได้ (Output)
  status: string;
  station: number;
  shipping_time: string;
  start_time: string;
  end_time: string;
  UpdatedAt?: string;
}

// Merged Type for UI
interface Job extends ProductionOrder {
  product?: Product;
}

// --- Helper Functions ---

const formatDateTime = (dateStr?: string) => {
  if (!dateStr) return "-";
  if (dateStr.startsWith("0001")) return "-";
  const date = new Date(dateStr);
  return date.toLocaleString('th-TH', { 
    year: '2-digit', month: 'short', day: 'numeric', 
    hour: '2-digit', minute: '2-digit' 
  });
};

const getFactoryName = (id: number) => id === 1 ? "Factory A" : "Factory B";

const calculateTrays = (pieces: number, perTray: number) => {
    if(!perTray || perTray === 0) return 0;
    return Math.ceil(pieces / perTray);
}

// --- Components ---

// 1. Alert Modal
const CustomAlert = ({ isOpen, onClose, title, data }: { isOpen: boolean, onClose: () => void, title: string, data: Record<string, string | number> | null }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 transform transition-all scale-100">
                <div className="flex items-center space-x-2 text-indigo-600 mb-4">
                    <CheckCircle className="w-6 h-6" />
                    <h3 className="text-xl font-bold">{title}</h3>
                </div>
                
                <div className="space-y-2 bg-gray-50 p-4 rounded-md border border-gray-100">
                    {data && Object.entries(data).map(([key, value]) => (
                        <div key={key} className="flex justify-between border-b border-gray-200 pb-1 last:border-0 last:pb-0">
                            <span className="text-gray-500 font-medium">{key}</span>
                            <span className="text-gray-900 font-semibold">{value}</span>
                        </div>
                    ))}
                </div>

                <div className="mt-6 flex justify-end">
                    <button 
                        onClick={onClose}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
                    >
                        ตกลง
                    </button>
                </div>
            </div>
        </div>
    );
};

// 2. Report Issue Modal
const IssueModal = ({ 
    isOpen, onClose, onSubmit, maxQty 
}: { 
    isOpen: boolean, 
    onClose: () => void, 
    onSubmit: (topic: string, qty: number) => void,
    maxQty: number 
}) => {
    const [topic, setTopic] = useState("วัตถุดิบหมด");
    const [qty, setQty] = useState<string>("");
    const [error, setError] = useState("");

    useEffect(() => {
        if(isOpen) {
            setTimeout(() => {
                setQty("");
                setError("");
            }, 0);
        }
    }, [isOpen]);

    const handleSubmit = () => {
        const numQty = parseInt(qty);
        if (isNaN(numQty) || numQty <= 0) {
            setError("กรุณากรอกจำนวนที่ถูกต้อง");
            return;
        }
        if (numQty > maxQty) {
            setError(`จำนวนต้องไม่เกิน ${maxQty} ชิ้น`);
            return;
        }
        onSubmit(topic, numQty);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-6">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-red-600 flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5" /> แจ้งปัญหาการผลิต
                    </h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">หัวข้อปัญหา</label>
                        <select 
                            value={topic} 
                            onChange={(e) => setTopic(e.target.value)}
                            className="w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 border p-2"
                        >
                            <option value="วัตถุดิบหมด">วัตถุดิบหมด</option>
                            <option value="เครื่องเสีย">เครื่องเสีย</option>
                            <option value="ไหม้">ไหม้</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">จำนวนเสีย (ชิ้น) <span className="text-xs text-gray-500">(Max: {maxQty})</span></label>
                        <input 
                            type="number" 
                            value={qty}
                            onChange={(e) => setQty(e.target.value)}
                            className="w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 border p-2"
                            placeholder="ระบุจำนวน"
                        />
                        {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
                    </div>
                </div>

                <div className="mt-6 flex justify-end space-x-3">
                    <button onClick={onClose} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200">
                        ยกเลิก
                    </button>
                    <button onClick={handleSubmit} className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700">
                        แจ้งปัญหา
                    </button>
                </div>
            </div>
        </div>
    );
};

// 3. Main App Component
const ShopfloorApp = () => {
    // State
    const [jobs, setJobs] = useState<Job[]>([]);
    const [activeTab, setActiveTab] = useState(1);
    
    // Filters
    const [filterProduct, setFilterProduct] = useState("");
    const [filterFactory, setFilterFactory] = useState("all");
    const [filterStatus, setFilterStatus] = useState("all");
    const [filterDate, setFilterDate] = useState("");

    // Interaction State
    const [inputTrays, setInputTrays] = useState<Record<number, string>>({}); 
    
    // Modal & Alert State
    const [alertState, setAlertState] = useState<{isOpen: boolean, title: string, data: Record<string, string | number> | null}>({ isOpen: false, title: "", data: null });
    const [issueModalState, setIssueModalState] = useState<{isOpen: boolean, job: Job | null}>({ isOpen: false, job: null });

    // --- Init Data ---
    // FIXED: Corrected the useEffect location and variable names
    useEffect(() => {
        // Safe check for data existence
        const rawProduction = productionData?.data || [];
        const rawProducts = productData?.products || [];

        const merged = rawProduction.map((prod: any) => {
            const product = rawProducts.find((p: any) => p.id === prod.product_id);
            return { ...prod, product };
        });
        
        setTimeout(() => {
            setJobs(merged);
        }, 0);
    }, []);

    // --- Filtering Logic ---
    const filteredJobs = useMemo(() => {
        return jobs.filter(job => {
            // 1. Station Filter (Tab)
            if (job.station !== activeTab) return false;

            // 2. Product Name Filter
            if (filterProduct && !job.product?.name.toLowerCase().includes(filterProduct.toLowerCase())) return false;

            // 3. Factory Filter
            if (filterFactory !== "all" && job.factory_id.toString() !== filterFactory) return false;

            // 4. Status Filter
            if (filterStatus !== "all" && job.status !== filterStatus) return false;

            // 5. Date Filter (Check start_time)
            if (filterDate) {
                const jobDate = job.start_time.split("T")[0];
                if (jobDate !== filterDate) return false;
            }

            return true;
        });
    }, [jobs, activeTab, filterProduct, filterFactory, filterStatus, filterDate]);

    // --- Handlers ---

    const handleTrayInputChange = (jobId: number, value: string) => {
        setInputTrays(prev => ({ ...prev, [jobId]: value }));
    };

    const handleSendGoods = (job: Job) => {
        const inputValue = inputTrays[job.ID];
        const traysToSend = parseInt(inputValue || "0");
        const piecePerTray = job.product?.piece_per_tray || 1;
        const totalTraysAvailable = calculateTrays(job.import_quantity, piecePerTray);

        // Validation 1: Empty or Invalid
        if (!inputValue || isNaN(traysToSend)) {
             alert("กรุณากรอกจำนวนถาดที่จะส่ง"); 
             return;
        }

        // Validation 2: Logic Range
        if (traysToSend < 0 || traysToSend > totalTraysAvailable) {
            alert("จำนวนไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง");
            return;
        }
        
        // Calculate Pieces
        const piecesToSend = traysToSend * piecePerTray;

        // Show Success Alert
        setAlertState({
            isOpen: true,
            title: "ส่งสินค้าสำเร็จ",
            data: {
                "ProductNam": job.product?.name || "-",
                "Shipping Time": job.shipping_time,
                "Factory": getFactoryName(job.factory_id),
                "จำนวนถาดที่ส่ง": traysToSend,
                "จำนวนชิ้นที่ส่ง": piecesToSend,
                "Station ที่ส่ง": `Station ${job.station}`,
                "เวลาที่ส่ง": new Date().toLocaleTimeString('th-TH')
            }
        });
        
        // Clear input
        handleTrayInputChange(job.ID, "");
    };

    const handleOpenIssueModal = (job: Job) => {
        setIssueModalState({ isOpen: true, job });
    };

    const handleSubmitIssue = (topic: string, qty: number) => {
        const job = issueModalState.job;
        if (!job) return;

        // Close Modal
        setIssueModalState({ isOpen: false, job: null });

        // Show Alert
        setAlertState({
            isOpen: true,
            title: "แจ้งปัญหาสำเร็จ",
            data: {
                "ProductName": job.product?.name || "-",
                "Shipping Time": job.shipping_time,
                "Factory": getFactoryName(job.factory_id),
                "จำนวนชิ้นที่มีปัญหา": qty,
                "หัวข้อปัญหา": topic,
                "Station ที่ส่ง": `Station ${job.station}`,
                "เวลาที่ส่ง": new Date().toLocaleTimeString('th-TH')
            }
        });
    };

    return (
        <div className="w-screen min-h-screen bg-gray-100 font-sans text-gray-800">
            {/* --- Header --- */}
            <header className="bg-white shadow-sm sticky top-0 z-10 w-full">
                <div className="w-full px-0">
                    <div className="flex justify-between items-center h-16">
                        <div className="flex items-center gap-2">
                            <Factory className="w-6 h-6 text-indigo-600" />
                            <h1 className="text-xl font-bold text-gray-900">Production App Shopfloor</h1>
                        </div>
                        <div className="text-sm text-gray-500">
                            {new Date().toLocaleDateString('th-TH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                        </div>
                    </div>
                </div>
            </header>

            {/* --- Tab Navigation --- */}
            <div className="bg-white border-b border-gray-200 w-full">
                <div className="w-full px-0">
                    <nav className="-mb-px flex space-x-8">
                        {[1, 2, 3].map(station => (
                            <button
                                key={station}
                                onClick={() => setActiveTab(station)}
                                className={`
                                    whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors
                                    ${activeTab === station 
                                        ? 'border-indigo-500 text-indigo-600' 
                                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}
                                `}
                            >
                                <Package className="w-4 h-4" />
                                Station {station}
                            </button>
                        ))}
                    </nav>
                </div>
            </div>

            {/* --- Filters --- */}
            <div className="w-full px-0 py-6">
                <div className="bg-white p-4 rounded-lg shadow-sm grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search className="h-4 w-4 text-gray-400" />
                        </div>
                        <input
                            type="text"
                            placeholder="ค้นหา Product..."
                            value={filterProduct}
                            onChange={(e) => setFilterProduct(e.target.value)}
                            className="pl-10 block w-full rounded-md border-gray-300 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm border p-2"
                        />
                    </div>
                    
                    <select 
                        value={filterFactory} 
                        onChange={(e) => setFilterFactory(e.target.value)}
                        className="block w-full rounded-md border-gray-300 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm border p-2"
                    >
                        <option value="all">ทุกโรงงาน</option>
                        <option value="1">Factory A</option>
                        <option value="2">Factory B</option>
                    </select>

                    <select 
                        value={filterStatus} 
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="block w-full rounded-md border-gray-300 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm border p-2"
                    >
                        <option value="all">สถานะทั้งหมด</option>
                        <option value="init">Init</option>
                        <option value="processing">Processing</option>
                        <option value="finished">Finished</option>
                    </select>

                    <div className="relative">
                        <input
                            type="date"
                            value={filterDate}
                            onChange={(e) => setFilterDate(e.target.value)}
                            className="block w-full rounded-md border-gray-300 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm border p-2"
                        />
                    </div>

                    <div className="flex items-center justify-center text-sm text-gray-500 bg-gray-50 rounded-md border border-gray-200">
                        <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> Ship Time Filter</span>
                    </div>
                </div>
            </div>

            {/* --- Content Grid --- */}
            <main className="w-full px-0 pb-12">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6 w-full">
                    {filteredJobs.length === 0 ? (
                        <div className="col-span-full text-center py-12 text-gray-400">
                            ไม่พบข้อมูลการผลิต
                        </div>
                    ) : filteredJobs.map((job) => {
                        const piecePerTray = job.product?.piece_per_tray || 1;
                        const totalTrays = calculateTrays(job.import_quantity, piecePerTray);
                        
                        return (
                            <div key={job.ID} className="bg-white rounded-lg shadow hover:shadow-md transition-shadow duration-200 border border-gray-100 overflow-hidden flex flex-col">
                                {/* Card Header */}
                                <div className="p-4 bg-gray-50 border-b border-gray-100 flex justify-between items-start">
                                    <div>
                                        <h3 className="text-lg font-bold text-gray-900 line-clamp-1">{job.product?.name || "Unknown Product"}</h3>
                                        <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
                                            <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">{getFactoryName(job.factory_id)}</span>
                                            <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Ship: {job.shipping_time.substring(0,5)}</span>
                                        </div>
                                    </div>
                                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                                        job.status === 'finished' ? 'bg-green-100 text-green-800' : 
                                        job.status === 'processing' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'
                                    }`}>
                                        {job.status.toUpperCase()}
                                    </span>
                                </div>

                                {/* Card Body: Stats */}
                                <div className="p-4 grid grid-cols-2 gap-4 text-sm flex-grow">
                                    <div className="bg-gray-50 p-2 rounded">
                                        <p className="text-gray-500 text-xs">จำนวนทั้งหมด</p>
                                        <p className="font-semibold text-gray-900">{job.import_quantity} ชิ้น</p>
                                    </div>
                                    <div className="bg-blue-50 p-2 rounded">
                                        <p className="text-blue-500 text-xs">จำนวนถาด (Auto)</p>
                                        <p className="font-semibold text-blue-900">{totalTrays} ถาด</p>
                                    </div>
                                    <div className="bg-green-50 p-2 rounded">
                                        <p className="text-green-500 text-xs">ผลิตได้</p>
                                        <p className="font-semibold text-green-900">{job.export_quantity} ชิ้น</p>
                                    </div>
                                    <div className="bg-red-50 p-2 rounded">
                                        <p className="text-red-500 text-xs">ของเสีย</p>
                                        <p className="font-semibold text-red-900">{job.lost_quantity} ชิ้น</p>
                                    </div>
                                    <div className="col-span-2 text-xs text-gray-400 mt-2 text-right">
                                        Updated: {formatDateTime(job.UpdatedAt)}
                                    </div>
                                </div>

                                {/* Card Footer: Actions */}
                                <div className="p-4 bg-gray-50 border-t border-gray-100 space-y-3">
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">
                                            จำนวนสินค้าที่จะส่ง (ถาด) <span className="text-gray-400 font-normal">/ {totalTrays}</span>
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            max={totalTrays}
                                            value={inputTrays[job.ID] || ""}
                                            onChange={(e) => handleTrayInputChange(job.ID, e.target.value)}
                                            className="block w-full rounded-md border-gray-300 shadow-sm focus:ring-indigo-500 focus:border-indigo-500 text-sm border p-2"
                                            placeholder="กรอกจำนวนถาด"
                                        />
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleSendGoods(job)}
                                            className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 transition-colors text-sm font-medium flex items-center justify-center gap-2"
                                        >
                                            <Truck className="w-4 h-4" /> ส่งสินค้า
                                        </button>
                                        <button
                                            onClick={() => handleOpenIssueModal(job)}
                                            className="flex-1 bg-white text-red-600 border border-red-200 px-4 py-2 rounded-md hover:bg-red-50 transition-colors text-sm font-medium flex items-center justify-center gap-2"
                                        >
                                            <AlertTriangle className="w-4 h-4" /> แจ้งปัญหา
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </main>

            {/* --- Modals --- */}
            <IssueModal 
                isOpen={issueModalState.isOpen}
                onClose={() => setIssueModalState({ isOpen: false, job: null })}
                onSubmit={handleSubmitIssue}
                maxQty={issueModalState.job?.import_quantity || 0}
            />

            <CustomAlert 
                isOpen={alertState.isOpen}
                onClose={() => setAlertState({ ...alertState, isOpen: false })}
                title={alertState.title}
                data={alertState.data}
            />
        </div>
    );
};

export default ShopfloorApp;