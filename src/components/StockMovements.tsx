import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";
import { Modal } from "./Modal";
import { StockMovementForm } from "./StockMovementForm";

export function StockMovements() {
  const [selectedType, setSelectedType] = useState<string>("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [showMovementForm, setShowMovementForm] = useState(false);
  const [movementType, setMovementType] = useState<"inbound" | "outbound" | "adjustment" | "transfer">("inbound");

  const movements = useQuery(api.stock.getStockMovements, {
    type: (selectedType as any) || undefined,
    startDate: startDate ? new Date(startDate).getTime() : undefined,
    endDate: endDate ? new Date(endDate).getTime() : undefined,
    limit: 100,
  });

  const handleNewMovement = (type: "inbound" | "outbound" | "adjustment" | "transfer") => {
    setMovementType(type);
    setShowMovementForm(true);
  };

  if (movements === undefined) {
    return (
      <div className="p-3 sm:p-4 lg:p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 sm:h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start mb-4 sm:mb-6 gap-3 sm:gap-4">
        <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900">Stock Movements</h2>
        <div className="grid grid-cols-2 sm:flex gap-2">
          <button
            onClick={() => handleNewMovement("inbound")}
            className="bg-green-600 text-white px-2 sm:px-3 py-1.5 sm:py-2 rounded-md hover:bg-green-700 transition-colors text-xs sm:text-sm font-medium"
          >
            <span className="hidden sm:inline">📥 Receive Goods</span>
            <span className="sm:hidden">📥 Receive</span>
          </button>
          <button
            onClick={() => handleNewMovement("outbound")}
            className="bg-blue-600 text-white px-2 sm:px-3 py-1.5 sm:py-2 rounded-md hover:bg-blue-700 transition-colors text-xs sm:text-sm font-medium"
          >
            <span className="hidden sm:inline">📤 Dispatch Goods</span>
            <span className="sm:hidden">📤 Dispatch</span>
          </button>
          <button
            onClick={() => handleNewMovement("adjustment")}
            className="bg-yellow-600 text-white px-2 sm:px-3 py-1.5 sm:py-2 rounded-md hover:bg-yellow-700 transition-colors text-xs sm:text-sm font-medium"
          >
            <span className="hidden sm:inline">⚖️ Adjust Stock</span>
            <span className="sm:hidden">⚖️ Adjust</span>
          </button>
          <button
            onClick={() => handleNewMovement("transfer")}
            className="bg-purple-600 text-white px-2 sm:px-3 py-1.5 sm:py-2 rounded-md hover:bg-purple-700 transition-colors text-xs sm:text-sm font-medium"
          >
            <span className="hidden sm:inline">🔄 Transfer</span>
            <span className="sm:hidden">🔄 Transfer</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-3 sm:p-4 lg:p-6 rounded-lg shadow-sm border mb-4 sm:mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Movement Type</label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
            >
              <option value="">All Types</option>
              <option value="inbound">Inbound</option>
              <option value="outbound">Outbound</option>
              <option value="adjustment">Adjustment</option>
              <option value="transfer">Transfer</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Movements Table */}
      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date & Time
                </th>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Product
                </th>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Quantity
                </th>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">
                  Location
                </th>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden lg:table-cell">
                  Reference
                </th>
                <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden lg:table-cell">
                  User
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {movements.map((movement) => (
                <tr key={movement._id}>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-xs sm:text-sm text-gray-900">
                    <div className="sm:hidden">
                      {new Date(movement.createdAt).toLocaleDateString()}
                    </div>
                    <div className="hidden sm:block">
                      {new Date(movement.createdAt).toLocaleString()}
                    </div>
                  </td>
                  <td className="px-3 sm:px-6 py-4">
                    <div className="text-xs sm:text-sm font-medium text-gray-900 truncate max-w-[120px] sm:max-w-none">
                      {movement.productName}
                    </div>
                    <div className="text-xs text-gray-500">{movement.productSku}</div>
                  </td>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        movement.type === "inbound"
                          ? "bg-green-100 text-green-800"
                          : movement.type === "outbound"
                          ? "bg-blue-100 text-blue-800"
                          : movement.type === "adjustment"
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-purple-100 text-purple-800"
                      }`}
                    >
                      {movement.type}
                    </span>
                  </td>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                    <span
                      className={`text-xs sm:text-sm font-medium ${
                        movement.quantity > 0 ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {movement.quantity > 0 ? "+" : ""}{movement.quantity}
                    </span>
                  </td>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-xs sm:text-sm text-gray-900 hidden md:table-cell">
                    {movement.type === "transfer" ? (
                      <div>
                        <div className="text-xs text-gray-500">From: {movement.fromLocationName || "Default"}</div>
                        <div className="text-xs text-gray-500">To: {movement.toLocationName || "Default"}</div>
                      </div>
                    ) : (
                      movement.locationName || "Default"
                    )}
                  </td>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-xs sm:text-sm text-gray-900 hidden lg:table-cell">
                    {movement.reference || "-"}
                  </td>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-xs sm:text-sm text-gray-900 hidden lg:table-cell">
                    {movement.createdByName}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {movements.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500">No stock movements found</p>
          </div>
        )}
      </div>

      {/* Stock Movement Form Modal */}
      {showMovementForm && (
        <Modal
          onClose={() => setShowMovementForm(false)}
          title={`${movementType.charAt(0).toUpperCase() + movementType.slice(1)} Stock`}
        >
          <StockMovementForm
            type={movementType}
            onClose={() => setShowMovementForm(false)}
          />
        </Modal>
      )}
    </div>
  );
}
