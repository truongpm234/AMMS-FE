"use client";
import { materialsApi } from "@/apiRequests/materials";
import { purchasesApi } from "@/apiRequests/purchase";
import { supplierApi } from "@/apiRequests/supplier";
import SupplierQuoteCard from "@/components/Card/SupplierQuoteCard ";
import LoadingOverlay from "@/components/common/LoadingOverlay";
import { FloatingInputAntd } from "@/components/Input/FloatingInput";
import { useProduction } from "@/context/ProductionContext";
import {
  showErrorToast,
  showSuccessToast,
  showWarningToast,
} from "@/utils/toastService";
import { useQuery } from "@tanstack/react-query";
import { Modal, Rate, Spin } from "antd";
import { useEffect, useState } from "react";
import { BiEnvelope, BiPlus, BiSearch, BiTime } from "react-icons/bi";
import { BsCheckCircle, BsClock, BsTruck, BsX } from "react-icons/bs";

interface SelectedMaterial {
  material_id: string;
  ui_id: string;
  quantity: number;
  price: number;
  miss_id?: number;
}

export default function PurchaseManagement() {
  const [activeTab, setActiveTab] = useState<
    "pending" | "ordered" | "received"
  >("pending");
  const [directMaterialId, setDirectMaterialId] = useState<string | null>(null);
  const [directQuantity, setDirectQuantity] = useState<number | null>(null);
  const [directSupplierId, setDirectSupplierId] = useState<number | null>(null);
  //=====
  const [showDirectPO, setShowDirectPO] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { materials } = useProduction();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  useEffect(() => {
    if (needsRefresh) {
      window.location.reload();
    }
  }, [needsRefresh]);

  const [showSupplierPopup, setShowSupplierPopup] = useState(false);
  // const [selectedDate, setSelectedDate] = useState<dayjs.Dayjs | null>(null);
  const [supplierSearch, setSupplierSearch] = useState("");
  const [supplierId, setSupplierId] = useState<number | null>(null);
  const [quotePopupMaterial, setQuotePopupMaterial] = useState<{
    material_id: string | number;
    ui_id: string; // Added ui_id
    material_name: string;
    quantity: number;
    unit: string;
  } | null>(null);

  const [selectedMaterials, setSelectedMaterials] = useState<
    SelectedMaterial[]
  >([]);
  const [supplier, setSupplier] = useState("Chọn nhà cung cấp");
  // const [deliveryDate, setDeliveryDate] = useState<dayjs.Dayjs | null>(null);
  const [materialQuantities, setMaterialQuantities] = useState<
    Record<string, number>
  >({});
  const [selectedSuppliers, setSelectedSuppliers] = useState<
    Record<string | number, any>
  >({});

  const handleSelectSupplier = (supplier: any) => {
    if (!quotePopupMaterial) return;

    // Lưu supplier đã chọn
    setSelectedSuppliers((prev) => ({
      ...prev,
      [quotePopupMaterial.material_id]: supplier, // Keep using material_id for supplier cache? Or ui_id?
      // If we authorize different suppliers for split lines of same material, we should use ui_id?
      // But selectedSuppliers seems to be a cache map.
      // Let's keep material_id for general cache, but for selectedMaterials update we MUST use ui_id.
    }));

    // Cập nhật selectedMaterials nếu material đó đang được chọn
    setSelectedMaterials((prev) =>
      prev.map((item) =>
        item.ui_id === quotePopupMaterial.ui_id // Match by UI ID
          ? {
            ...item,
            supplier_id: supplier.id,
            supplier_name: supplier.name,
            price: supplier.price,
            total_price: supplier.price * quotePopupMaterial.quantity,
          }
          : item
      )
    );

    // Hiển thị thông báo
    alert(
      `Đã chọn nhà cung cấp ${supplier.name} cho ${quotePopupMaterial.material_name}`
    );

    // Đóng popup
    handleClosePopup();
  };


  const {
    isPending,
    error,
    data: suppliersData,
  } = useQuery({
    queryKey: ["supplier"],
    queryFn: async () => {
      try {
        const response = await supplierApi.getList(1, 100);
        return response.data;
      } catch (error) {
        console.error("Error fetching orders:", error);
        return { orders: [], products: [], materials: [] };
      }
    },
    initialData: [],
    // staleTime: 5 * 60 * 1000,
  });

  // Lấy danh sách đơn đặt hàng
  const { isPending: poLoading, data: poData, refetch: refetchPO } = useQuery({
    queryKey: ["purchase-orders"],
    queryFn: async () => {
      try {
        const response = await purchasesApi.getList(1, 100);
        return response.data;
      } catch (error) {
        console.error("Error fetching purchase orders:", error);
        return [];
      }
    },
  });

  const { data: allMaterials = [], isPending: allMaterialLoading, refetch: refetchAllMaterials } = useQuery({
    queryKey: ["all-materials"],
    queryFn: async () => {
      try {
        const response: any = await materialsApi.getAll();
        return response?.data ?? response ?? [];
      } catch (error) {
        console.error("Error fetching all materials:", error);
        return [];
      }
    },
  });

  // Lấy danh sách vật tư cần đặt hàng
  const { data: missing_materials = [], isPending: materialLoading, refetch: refetchMissingMaterials } = useQuery({
    queryKey: ["missing-materials"],
    queryFn: async () => {
      try {
        const response = await materialsApi.getListMissingMaterial(1, 100);
        // Chỉ lấy is_buy = false và is_active = true. `?? []` tránh ném khi BE trả null.
        return (response?.data ?? []).filter((m: any) => !m.file_purpose && m.is_active === true);
      } catch (error) {
        console.error("Error fetching purchase orders:", error);
        return [];
      }
    },
  });

  const [displayMaterials, setDisplayMaterials] = useState<any[]>([]);
  const [isDataInitialized, setIsDataInitialized] = useState(false);

  // Sync missing_materials to displayMaterials
  useEffect(() => {
    if (missing_materials && missing_materials.length > 0 && !isDataInitialized) {
      // Initialize with unique IDs
      const initialized = missing_materials.map((m: any, index: number) => ({
        ...m,
        ui_id: `${m.material_id}-${Date.now()}-${index}`, // Simple unique ID
        quantity: m.quantity, // Initialize quantity
        originalNeeded: m.needed // Track original if needed for logic, though splitting changes this context
      }));
      setDisplayMaterials(initialized);
      setIsDataInitialized(true);
    }
  }, [missing_materials, isDataInitialized]);

  // Also handle refetch if needed (reset). For now, assume single load.

  const handleQuantityBlur = (ui_id: string, newQuantity: number) => {
    // Valid Implementation outside setState
    const currentItem = displayMaterials.find((item) => item.ui_id === ui_id);
    if (!currentItem) return;

    // Check condition
    if (newQuantity < currentItem.needed && newQuantity > 0) {
      Modal.confirm({
        title: "Xác nhận tách dòng",
        content: (
          <div>
            <p>Bạn có muốn tách nguyên vật liệu này thành 2 yêu cầu mua hàng không?</p>
            {/* <ul className="mt-2 list-disc list-inside">
              <li>
                Dòng 1: <b>{newQuantity}</b> {currentItem.unit}
              </li>
              <li>
                Dòng 2: <b>{(currentItem.needed - newQuantity).toFixed(1)}</b>{" "}
                {currentItem.unit}
              </li>
            </ul> */}
          </div>
        ),
        okText: "Đồng ý",
        cancelText: "Không",
        onOk() {
          setDisplayMaterials((prev) => {
            const idx = prev.findIndex((item) => item.ui_id === ui_id);
            if (idx === -1) return prev;

            const item = prev[idx];
            const remainder = item.needed - newQuantity;

            // Update Current Item
            const updatedItem = {
              ...item,
              quantity: newQuantity,
              needed: newQuantity, // Update needed to match the new split reality
            };

            // Create New Item
            const newItem = {
              ...item,
              ui_id: `${item.material_id}-${Date.now()}-${Math.random()
                .toString(36)
                .substr(2, 9)}`,
              quantity: remainder,
              needed: remainder,
            };

            const newArr = [...prev];
            newArr[idx] = updatedItem;
            newArr.splice(idx + 1, 0, newItem); // Insert after

            return newArr;
          });
        },
        onCancel() {
          // User denied split.
          // Just update the quantity but allow it to be less than needed
          setDisplayMaterials((prev) =>
            prev.map((item) =>
              item.ui_id === ui_id ? { ...item, quantity: newQuantity } : item
            )
          );
        },
      });
    } else {
      // Just update quantity
      setDisplayMaterials((prev) =>
        prev.map((item) =>
          item.ui_id === ui_id ? { ...item, quantity: newQuantity } : item
        )
      );
    }
  };

  // Lấy nhà cung cấp theo material id khi mở popup khảo giá
  const {
    data: suppliers = [],
    isLoading: loadingSuppliers,
    error: supplierError,
    refetch,
  } = useQuery({
    queryKey: ["supplier-by-id", quotePopupMaterial?.material_id],
    queryFn: async () => {
      try {
        if (!quotePopupMaterial?.material_id) {
          return [];
        }

        const response = await supplierApi.getByMaterialId(
          quotePopupMaterial.material_id.toString()
        );

        // Đảm bảo luôn có return
        return response || [];
      } catch (error: any) {
        console.error("Error fetching suppliers:", error);
        return []; // Luôn return mảng rỗng thay vì undefined
      }
    },
    // enabled: !!quotePopupMaterial,
    // staleTime: 5 * 60 * 1000,
  });


  if (materialLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      </div>
    );
  }


  // Xử lý tạo phiếu mua nguyên vật liệu với nhiều vật tư
  const handleCreateBulkPO = async () => {
    if (selectedMaterials.length === 0) {
      showWarningToast("Vui lòng chọn ít nhất một vật tư để tạo phiếu");
      return;
    }

    setIsSubmitting(true);
    try {
      const miss_ids = selectedMaterials.map((m) => m.miss_id).filter(Boolean) as number[];
      if (miss_ids.length > 0) {
        const response: any = await materialsApi.generatePurchasePDF(miss_ids);
        showSuccessToast("Tạo phiếu mua nguyên vật liệu thành công!");

        const fileUrl = response?.file_url || response?.data?.file_url;
        if (fileUrl) {
          setPdfUrl(fileUrl);
          setShowPdfModal(true);
        }

        // Reset form
        setSelectedMaterials([]);
        setMaterialQuantities({});

        // Refetch data
        setIsDataInitialized(false);
        refetchMissingMaterials();

        // Kích hoạt làm mới trang thông qua useEffect
        if (!fileUrl) {
          setNeedsRefresh(true);
        }
      } else {
        showWarningToast("Không tìm thấy thông tin vật tư bị thiếu hợp lệ để tạo phiếu");
      }
    } catch (error) {
      console.error("Error generating PDF:", error);
      showErrorToast("Đã xảy ra lỗi khi tạo phiếu mua nguyên vật liệu");
    } finally {
      setIsSubmitting(false);
    }
  };



  /**
   * BE không có khái niệm purchase order với state machine Ordered/Delivered.
   * Trạng thái nằm trong 3 field của MissingMaterialDto:
   *   - chưa xử lý  : is_buy != true && file_purpose == null
   *   - đã tạo phiếu: is_buy == true || file_purpose != null
   *   - đã nhập kho : bản ghi biến mất khỏi list sau recalculate
   * poData (getList) cũng chính là danh sách vật tư thiếu, chỉ khác filter.
   */
  const getMissingByState = (state: "processed" | "unprocessed") => {
    const rows: any[] = Array.isArray(poData) ? poData : [];
    return rows.filter((m) =>
      state === "processed"
        ? m.is_buy === true || !!m.file_purpose
        : !m.file_purpose && m.is_buy !== true
    );
  };

  const processedMaterials = getMissingByState("processed");
  const unprocessedMaterials = getMissingByState("unprocessed");

  // Mở popup khảo giá
  const handleOpenQuotePopup = (pr: any, currentQuantity: number) => {
    setQuotePopupMaterial({
      material_id: pr.material_id,
      ui_id: pr.ui_id,
      material_name: pr.material_name,
      quantity: currentQuantity,
      unit: pr.unit,
    });
  };

  const handleClosePopup = () => {
    setQuotePopupMaterial(null);
  };

  // Hàm disabledDate để disable ngày lễ
  // const disabledDate = (current: dayjs.Dayjs) => {
  //   if (!current) return false;

  //   // Ngày trong quá khứ
  //   if (current.isBefore(dayjs(), "day")) {
  //     return true;
  //   }

  //   // Quá 30 ngày
  //   if (current.isAfter(dayjs().add(60, "day"), "day")) {
  //     return true;
  //   }

  //   // Ngày lễ
  //   return isVietnamHoliday(current);
  // };

  // const handleDateChange = (date: dayjs.Dayjs | null) => {
  //   setDeliveryDate(date);
  // };

  return (
    <div className="min-h-screen bg-gray-50 ">
      {/* Header với Tab Bar và Search */}
      <div className="mb-8">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Quản lý Đặt hàng</h1>


        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <BiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm vật tư, nhà cung cấp, mã đơn hàng..."
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab("pending")}
            className={`flex items-center gap-2 px-6 py-3 font-medium border-b-2 transition-colors ${activeTab === "pending"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
          >
            <BsClock className="w-4 h-4" />
            Chưa xử lý ({missing_materials.length})
          </button>
          {/* tab này là vật tư đã tạo phiếu PDF, không phải đang chờ giao */}
          <button
            onClick={() => setActiveTab("ordered")}
            className={`flex items-center gap-2 px-6 py-3 font-medium border-b-2 transition-colors ${activeTab === "ordered"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
          >
            <BsTruck className="w-4 h-4" />
            Đã tạo phiếu ({processedMaterials.length})
          </button>
          {/* đã nhập kho không phải trạng thái đọc được, bản ghi biến mất
              khỏi danh sách sau recalculate nên tab này chỉ là nhật ký tạm */}
          <button
            onClick={() => setActiveTab("received")}
            className={`flex items-center gap-2 px-6 py-3 font-medium border-b-2 transition-colors ${activeTab === "received"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
          >
            <BsCheckCircle className="w-4 h-4" />
            Đã nhập kho (tự ẩn khỏi danh sách)
          </button>
        </div>
      </div>

      {/* Nội dung theo Tab */}
      <div className="mt-6">
        {/* Tab 1: Chờ đặt hàng - TABLE LAYOUT */}
        {activeTab === "pending" && (
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="mb-6">
              <h2 className="text-lg font-semibold mb-4">
                Vật tư cần mua ({missing_materials.length})
              </h2>

              {/* Table */}
              <div className="overflow-hidden rounded-lg border border-gray-200">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr className="border-b border-gray-200">
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-10">
                        <input
                          type="checkbox"
                          checked={
                            displayMaterials.length > 0 &&
                            selectedMaterials.length === displayMaterials.length
                          }
                          onChange={(e) => {
                            if (e.target.checked) {
                              const allMaterials = displayMaterials.map((pr: any) => ({
                                material_id: pr.material_id,
                                ui_id: pr.ui_id,
                                quantity: Math.round(pr.quantity),
                                price: 0,
                                miss_id: pr.miss_id,
                              }));
                              setSelectedMaterials(allMaterials);
                            } else {
                              setSelectedMaterials([]);
                            }
                          }}
                          className="rounded"
                        />
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-50">
                        Tên NVL
                      </th>
                      <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider text-end">
                        SL cần mua
                      </th>
                      <th className="px-4 py-3  text-xs font-medium text-gray-500 uppercase tracking-wider text-end">
                        Tồn Kho
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-37.5">
                        Đơn vị
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Ngày yêu cầu
                      </th>

                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {displayMaterials.map((pr: any) => {
                      // const currentQuantity = Math.round(parseFloat(pr.quantity) || 0);
                      // const displayValue = currentQuantity.toFixed(0);

                      return (
                        <tr
                          key={pr.ui_id}
                          className={`hover:bg-gray-50 ${selectedMaterials.some(
                            (m) => m.ui_id === pr.ui_id
                          )
                            ? "bg-blue-50"
                            : ""
                            }`}
                        >
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={selectedMaterials.some(m => m.ui_id === pr.ui_id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedMaterials(prev => [
                                    ...prev,
                                    {
                                      material_id: pr.material_id,
                                      ui_id: pr.ui_id,
                                      quantity: pr.quantity,
                                      price: 0,
                                      miss_id: pr.miss_id,
                                    },
                                  ]);
                                } else {
                                  setSelectedMaterials(prev =>
                                    prev.filter(item => item.ui_id !== pr.ui_id)
                                  );
                                }
                              }}
                              className="rounded"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div>
                              <div className="font-medium text-gray-900">
                                {pr.material_name}
                              </div>
                              <div className="text-sm text-gray-500">
                                Mã: {pr.material_id}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-gray-900 text-end">
                              {pr.quantity}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-gray-900 text-end">
                              {pr.available.toFixed(0)}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-gray-900">
                              {pr.unit}
                            </div>
                          </td>

                          {/* <td className="px-4 py-3">
                  {pr.order ? (
                    <>
                      <div className="font-medium text-gray-900 truncate max-w-[140px]">
                        {pr.order.customer_name}
                      </div>
                      <div className="text-sm text-gray-500">SL: {pr.order.quantity}</div>
                    </>
                  ) : (
                    <span className="text-sm text-gray-400">-</span>
                  )}
                </td> */}
                          <td className="px-4 py-3 text-sm text-gray-500">
                            {new Date(pr.request_date).toLocaleDateString(
                              "vi-VN"
                            )}
                          </td>
                          {/* <td className="px-4 py-3 text-sm text-gray-500">
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenQuotePopup(pr, pr.quantity)
                              }
                              className="mt-2 bg-accent px-2 py-1 rounded-md text-primary"
                            >
                              Khảo giá
                            </button>
                          </td> */}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* Supplier Selection by item id Popup */}
                {quotePopupMaterial && (
                  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg w-full max-w-4xl max-h-[80vh] overflow-hidden">
                      {/* Header */}
                      <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-3">
                            <h3 className="text-lg font-semibold text-gray-900">
                              Khảo giá: {quotePopupMaterial.material_name}
                            </h3>
                            Mã vật tư:{" "}
                            <span className="font-medium">
                              {quotePopupMaterial.material_id}
                            </span>
                          </div>

                          {/* <div className="text-sm text-gray-600 mt-1"> */}
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              Số lượng:{" "}
                              <span className="font-medium">
                                {quotePopupMaterial.quantity}{" "}
                                {quotePopupMaterial.unit}
                              </span>
                            </div>
                          </div>
                          {/* </div> */}

                          <button
                            onClick={handleClosePopup}
                            className="text-gray-400 hover:text-gray-600 text-xl"
                          >
                            ✕
                          </button>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="p-6 overflow-y-auto max-h-[60vh]">
                        {loadingSuppliers ? (
                          <div className="flex justify-center items-center py-12">
                            <Spin size="large" />
                            <span className="ml-3 text-gray-600">
                              Đang tải danh sách nhà cung cấp...
                            </span>
                          </div>
                        ) : supplierError ? (
                          <div className="text-center py-12">
                            <div className="text-red-500 mb-2">
                              Không thể tải danh sách nhà cung cấp
                            </div>
                            <button
                              onClick={() => refetch()}
                              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                            >
                              Thử lại
                            </button>
                          </div>
                        ) : suppliers.length === 0 ? (
                          <div className="text-center py-12 text-gray-400">
                            <p>
                              Không tìm thấy nhà cung cấp nào cho vật tư này
                            </p>
                          </div>
                        ) : (
                          <>
                            <h4 className="font-medium text-gray-900 mb-4">
                              Có {suppliers.length} nhà cung cấp có thể cung cấp
                            </h4>
                            <div className="space-y-4">
                              {suppliers.map((supplier: any) => (
                                <SupplierQuoteCard
                                  key={supplier.id}
                                  supplier={supplier}
                                  material={quotePopupMaterial}
                                  onSelect={() =>
                                    handleSelectSupplier(supplier)
                                  }
                                />
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {displayMaterials.length === 0 && (
                  <div className="text-center py-12 text-gray-400">
                    <BsClock className="w-12 h-12 mx-auto mb-3" />
                    <p>Không có vật tư nào cần đặt hàng</p>
                  </div>
                )}
              </div>
            </div>

            {/* Form tạo đơn hàng */}
            {selectedMaterials.length > 0 && (
              <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex flex-col md:flex-row items-center justify-end gap-4">
                  <div className="flex items-center gap-4">
                    <div className="text-sm font-medium text-gray-700">
                      Đã chọn{" "}
                      <span className="text-blue-600">
                        {selectedMaterials.length}
                      </span>{" "}
                      vật tư
                    </div>
                    <button
                      onClick={handleCreateBulkPO}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
                    >
                      Tạo phiếu mua nguyên vật liệu
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Đã tạo phiếu (is_buy / file_purpose) */}
        {activeTab === "ordered" && (
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      STT
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Vật tư
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Số lượng cần mua
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Thành tiền
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Phiếu đề xuất
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {/*
                   * BE_REQUESTS_ANSWER.md YC 11.2 — shape THẬT là `MissingMaterialDto`
                   * (`material_name`, `quantity`, `unit`, `total_price`, `file_purpose`),
                   * KHÔNG có `purchaseId/supplierName/qtyOrdered`.
                   */}
                  {processedMaterials.map((m: any, index: number) => (
                    <tr key={m.miss_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {index + 1}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {m.material_name}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {m.quantity} {m.unit}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {(m.total_price ?? 0).toLocaleString("vi-VN")} ₫
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {/* `file_purpose` là URL public Cloudinary, KHÔNG hết hạn */}
                        {m.file_purpose ? (
                          <a
                            href={m.file_purpose}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline font-medium"
                          >
                            Xem phiếu PDF
                          </a>
                        ) : (
                          <span className="text-gray-400">Chưa có file</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {processedMaterials.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                        <BsTruck className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <p>Chưa có vật tư nào được tạo phiếu đề xuất mua</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* BE không có trạng thái "đã nhập kho" để truy vấn, sau khi import
            Excel + recalculate bản ghi biến mất khỏi missing_materials */}
        {activeTab === "received" && (
          <div className="bg-white rounded-lg border border-gray-200 p-10 text-center">
            <BsCheckCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-700 font-medium mb-2">
              Không có danh sách &quot;đã nhập kho&quot; để hiển thị
            </p>
            <p className="text-sm text-gray-500 max-w-xl mx-auto">
              Vật tư sau khi được nhập kho bằng file Excel sẽ{" "}
              <strong>tự biến mất khỏi danh sách vật tư thiếu</strong> ở lần tính
              lại kế tiếp (<code>POST /api/MissingMaterials/recalculate</code>).
              Xem tồn kho thực tế tại trang Quản lý kho.
            </p>
          </div>
        )}
      </div>

      {/* Direct Purchase Order Modal */}
      {showDirectPO && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold">Đặt hàng trực tiếp</h2>
                <button
                  onClick={() => setShowDirectPO(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <BsX className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-gray-700 mb-2">
                    Vật tư cần mua
                  </label>
                  <select
                    value={directMaterialId ?? ""}
                    onChange={(e) => setDirectMaterialId(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Chọn vật tư</option>
                    {allMaterials.map((material: any) => (
                      <option key={material.material_code || material.code || material.id || material.material_id} value={material.id || material.material_id}>
                        {material.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <FloatingInputAntd
                      className="h-[40px]"
                      label="Số lượng"
                      value={directQuantity}
                      valueType="integer"
                      required
                      min={1}
                      onChange={(e: any) => setDirectQuantity(e.target.value)}
                    />
                  </div>
                  {/*
            <div>
              <label className="block text-gray-700 mb-2">
                Nhà cung cấp
              </label>
              <select className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                <option value="">Chọn nhà cung cấp</option>
                {suppliersData.map((supplier: any) => (
                  <option key={supplier.supplierId} value={supplier}>
                    {supplier}
                  </option>
                ))}
              </select>
            </div>
            */}

                  {/* Nhà cung cấp (phiên bản đang dùng) */}
                  <div>
                    <select
                      value={directSupplierId ?? ""}
                      onChange={(e) =>
                        setDirectSupplierId(Number(e.target.value))
                      }
                      className="w-full h-[40px] px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Chọn nhà cung cấp</option>
                      {suppliersData.map((s: any) => (
                        <option key={s.supplierId} value={s.supplierId}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={async () => {
                      if (!directMaterialId || !directQuantity || !directSupplierId) {
                        showWarningToast("Vui lòng nhập đầy đủ thông tin");
                        return;
                      }

                      const quantity = Number(directQuantity);
                      if (quantity <= 0) {
                        showWarningToast("Số lượng phải lớn hơn 0");
                        return;
                      }

                      // tìm material trong allMaterials
                      const material = allMaterials.find(
                        (m: any) => m.id?.toString() === directMaterialId || m.material_id?.toString() === directMaterialId
                      );

                      if (!material) {
                        showWarningToast("Không tìm thấy vật tư hợp lệ");
                        return;
                      }
                      const materialIdNum = Number(material.id || material.material_id);
                      setIsSubmitting(true);
                      try {
                        const payload = {
                          supplier_id: Number(directSupplierId),
                          items: [
                            {
                              material_id: materialIdNum,
                              quantity,
                              price: 0,
                            },
                          ],
                        };

                        await purchasesApi.createPO(payload);

                        showSuccessToast("Tạo đơn đặt hàng trực tiếp thành công");
                        setShowDirectPO(false);
                        // Kích hoạt làm mới trang
                        setNeedsRefresh(true);
                      } catch (error: any) {
                        console.error("Create PO error:", error);
                        showErrorToast("Tạo đơn đặt hàng thất bại");
                      } finally {
                        setIsSubmitting(false);
                      }
                    }}
                    className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Tạo phiếu mua nguyên vật liệu
                  </button>
                  <button
                    onClick={() => setShowDirectPO(false)}
                    className="flex-1 bg-gray-200 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-300 transition-colors"
                  >
                    Hủy
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal hiển thị PDF */}
      <Modal
        title="Phiếu mua nguyên vật liệu"
        open={showPdfModal}
        onCancel={() => {
          setShowPdfModal(false);
          setNeedsRefresh(true);
        }}
        footer={null}
        width={1000}
        style={{ top: 20 }}
      >
        {pdfUrl && (
          <iframe
            src={pdfUrl}
            style={{ width: "100%", height: "85vh", border: "none" }}
            title="PDF Viewer"
          />
        )}
      </Modal>

      <LoadingOverlay isLoading={isSubmitting} />
    </div>
  );
}