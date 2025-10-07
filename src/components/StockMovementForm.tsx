import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { toast } from "sonner";

interface StockMovementFormProps {
  type: "inbound" | "outbound" | "adjustment" | "transfer";
  onClose: () => void;
}

export function StockMovementForm({ type, onClose }: StockMovementFormProps) {
  const [formData, setFormData] = useState({
    productId: "",
    locationId: "",
    quantity: 0,
    unitPrice: 0,
    reference: "",
    notes: "",
    reason: "",
    fromLocationId: "",
    toLocationId: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const products = useQuery(api.products.getProducts, { includeInactive: false });
  const locations = useQuery(api.locations.getLocations, { includeInactive: false });
  const recordMovement = useMutation(api.stock.recordStockMovement);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.productId) {
      toast.error("Please select a product");
      return;
    }

    if (formData.quantity === 0) {
      toast.error("Quantity cannot be zero");
      return;
    }

    if (type === "transfer" && (!formData.fromLocationId || !formData.toLocationId)) {
      toast.error("Please select both source and destination locations for transfer");
      return;
    }

    if (type === "transfer" && formData.fromLocationId === formData.toLocationId) {
      toast.error("Source and destination locations cannot be the same");
      return;
    }

    setIsSubmitting(true);
    try {
      const data: any = {
        productId: formData.productId,
        type,
        quantity: type === "outbound" ? -Math.abs(formData.quantity) : Math.abs(formData.quantity),
        reference: formData.reference || undefined,
        notes: formData.notes || undefined,
      };

      if (type === "transfer") {
        data.fromLocationId = formData.fromLocationId;
        data.toLocationId = formData.toLocationId;
      } else {
        data.locationId = formData.locationId || undefined;
      }

      if (type === "adjustment") {
        data.reason = formData.reason || undefined;
      }

      if (formData.unitPrice > 0) {
        data.unitPrice = formData.unitPrice;
      }

      await recordMovement(data);
      toast.success(`Stock ${type} recorded successfully`);
      onClose();
    } catch (error: any) {
      toast.error(error.message || `Failed to record ${type}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (products === undefined || locations === undefined) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
        <div className="h-10 bg-gray-200 rounded"></div>
        <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        <div className="h-10 bg-gray-200 rounded"></div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1 sm:mb-2">
          Product *
        </label>
        <select
          value={formData.productId}
          onChange={(e) => setFormData({ ...formData, productId: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
          required
        >
          <option value="">Select Product</option>
          {products.map((product) => (
            <option key={product._id} value={product._id}>
              {product.name} ({product.sku}) - Stock: {product.totalStock}
            </option>
          ))}
        </select>
      </div>

      {type === "transfer" ? (
        <div className="grid grid-cols-1 gap-3 sm:gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1 sm:mb-2">
              From Location *
            </label>
            <select
              value={formData.fromLocationId}
              onChange={(e) => setFormData({ ...formData, fromLocationId: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
              required
            >
              <option value="">Select Source Location</option>
              {locations.map((location) => (
                <option key={location._id} value={location._id}>
                  {location.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1 sm:mb-2">
              To Location *
            </label>
            <select
              value={formData.toLocationId}
              onChange={(e) => setFormData({ ...formData, toLocationId: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
              required
            >
              <option value="">Select Destination Location</option>
              {locations.map((location) => (
                <option key={location._id} value={location._id}>
                  {location.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1 sm:mb-2">
            Location
          </label>
          <select
            value={formData.locationId}
            onChange={(e) => setFormData({ ...formData, locationId: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
          >
            <option value="">Default Location</option>
            {locations.map((location) => (
              <option key={location._id} value={location._id}>
                {location.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1 sm:mb-2">
          Quantity *
        </label>
        <input
          type="number"
          min="1"
          value={formData.quantity}
          onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 0 })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
          required
        />
      </div>

      {(type === "inbound" || type === "adjustment") && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1 sm:mb-2">
            Unit Price
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={formData.unitPrice}
            onChange={(e) => setFormData({ ...formData, unitPrice: parseFloat(e.target.value) || 0 })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
          />
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1 sm:mb-2">
          Reference {type === "inbound" && "(PO Number, Invoice, etc.)"}
        </label>
        <input
          type="text"
          value={formData.reference}
          onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
          placeholder={type === "inbound" ? "PO-12345" : "Reference number"}
        />
      </div>

      {type === "adjustment" && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1 sm:mb-2">
            Reason for Adjustment
          </label>
          <select
            value={formData.reason}
            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
          >
            <option value="">Select Reason</option>
            <option value="damaged">Damaged Goods</option>
            <option value="expired">Expired Items</option>
            <option value="theft">Theft/Loss</option>
            <option value="count_error">Count Error</option>
            <option value="other">Other</option>
          </select>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1 sm:mb-2">
          Notes
        </label>
        <textarea
          value={formData.notes}
          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
          placeholder="Additional notes..."
        />
      </div>

      <div className="flex flex-col sm:flex-row justify-end space-y-2 sm:space-y-0 sm:space-x-3 pt-3 sm:pt-4">
        <button
          type="button"
          onClick={onClose}
          className="w-full sm:w-auto px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors text-sm font-medium"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full sm:w-auto px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
        >
          {isSubmitting ? "Recording..." : `Record ${type.charAt(0).toUpperCase() + type.slice(1)}`}
        </button>
      </div>
    </form>
  );
}
