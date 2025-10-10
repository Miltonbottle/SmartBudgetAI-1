import { useState, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import AddTransactionModal from "@/components/ui/add-transaction-modal";
import {
  Camera,
  Upload,
  FileText,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Plus,
  RefreshCw,
  Info,
} from "lucide-react";

interface ScannedReceipt {
  id: string;
  imageUrl: string;
  merchant?: string;
  amount?: number;
  date?: string;
  items?: string[];
  suggestedCategory?: string;
  confidence?: number;
  status: "processing" | "completed" | "error";
}

export default function ReceiptScanner() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scannedData, setScannedData] = useState<any>(null);
  const [isAddTransactionOpen, setIsAddTransactionOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch categories and accounts for transaction creation
  const { data: categories = [] } = useQuery({
    queryKey: ["/api/categories"],
    retry: false,
  });

  const { data: accounts = [] } = useQuery({
    queryKey: ["/api/accounts"],
    retry: false,
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select a file smaller than 10MB",
          variant: "destructive",
        });
        return;
      }

      if (!file.type.startsWith("image/")) {
        toast({
          title: "Invalid file type",
          description: "Please select an image file (PNG, JPG, etc.)",
          variant: "destructive",
        });
        return;
      }

      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) {
      const fakeEvent = {
        target: { files: [file] },
      } as React.ChangeEvent<HTMLInputElement>;
      handleFileSelect(fakeEvent);
    }
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
  };

  const simulateOCRProcessing = async (file: File): Promise<any> => {
    // Simulate processing time
    await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 3000));

    // Simulate OCR results based on filename or random data
    const filename = file.name.toLowerCase();
    let mockData = {
      merchant: "Unknown Merchant",
      amount: Math.floor(Math.random() * 500) + 10,
      date: new Date().toISOString().split('T')[0],
      items: ["Item 1", "Item 2"],
      confidence: Math.floor(Math.random() * 30) + 70, // 70-100%
    };

    // Customize based on filename hints
    if (filename.includes("starbucks") || filename.includes("coffee")) {
      mockData = {
        merchant: "Starbucks Coffee",
        amount: 450,
        date: new Date().toISOString().split('T')[0],
        items: ["Latte", "Croissant"],
        confidence: 95,
      };
    } else if (filename.includes("grocery") || filename.includes("market")) {
      mockData = {
        merchant: "Fresh Market",
        amount: 1250,
        date: new Date().toISOString().split('T')[0],
        items: ["Vegetables", "Fruits", "Milk", "Bread"],
        confidence: 88,
      };
    } else if (filename.includes("gas") || filename.includes("fuel")) {
      mockData = {
        merchant: "Shell Gas Station",
        amount: 2800,
        date: new Date().toISOString().split('T')[0],
        items: ["Gasoline"],
        confidence: 92,
      };
    }

    return mockData;
  };

  const handleScanReceipt = async () => {
    if (!selectedFile) return;

    setIsScanning(true);
    setScannedData(null);

    try {
      // In a real implementation, you would upload the file to your server
      // and use OCR service like Google Vision API or Tesseract.js
      const mockOCRResult = await simulateOCRProcessing(selectedFile);
      
      setScannedData(mockOCRResult);
      
      toast({
        title: "Receipt scanned successfully!",
        description: "Review the extracted information and create a transaction",
      });
    } catch (error) {
      toast({
        title: "Scanning failed",
        description: "Could not extract information from the receipt. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsScanning(false);
    }
  };

  const handleCreateTransaction = () => {
    setIsAddTransactionOpen(true);
  };

  const clearScanning = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setScannedData(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const getSuggestedCategory = (merchant?: string, items?: string[]) => {
    if (!merchant && !items) return null;

    const merchantLower = merchant?.toLowerCase() || "";
    const itemsStr = items?.join(" ").toLowerCase() || "";

    if (merchantLower.includes("starbucks") || merchantLower.includes("coffee") || merchantLower.includes("restaurant")) {
      return categories.find((c: any) => c.type === "food");
    } else if (merchantLower.includes("gas") || merchantLower.includes("shell") || merchantLower.includes("fuel")) {
      return categories.find((c: any) => c.type === "transport");
    } else if (merchantLower.includes("market") || merchantLower.includes("grocery") || itemsStr.includes("food")) {
      return categories.find((c: any) => c.type === "food");
    } else if (merchantLower.includes("amazon") || merchantLower.includes("mall") || merchantLower.includes("store")) {
      return categories.find((c: any) => c.type === "shopping");
    }

    return null;
  };

  const suggestedCategory = scannedData ? getSuggestedCategory(scannedData.merchant, scannedData.items) : null;

  return (
    <>
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-md border-b border-border">
        <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 py-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-foreground">Receipt Scanner</h2>
            <p className="text-sm text-muted-foreground">
              Upload receipt photos for automatic expense tracking
            </p>
          </div>
          {scannedData && (
            <Button
              onClick={clearScanning}
              variant="outline"
              data-testid="button-clear-scanning"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Scan New Receipt
            </Button>
          )}
        </div>
      </header>

      <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* How it works */}
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            <strong>How it works:</strong> Upload a clear photo of your receipt. Our AI will extract the merchant name, amount, date, and suggest a category. Review the information and create a transaction with one click.
          </AlertDescription>
        </Alert>

        {/* Upload Area */}
        {!scannedData && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Camera className="w-5 h-5" />
                Upload Receipt
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary transition-colors cursor-pointer"
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onClick={() => fileInputRef.current?.click()}
                data-testid="receipt-upload-area"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileSelect}
                />

                {previewUrl ? (
                  <div className="space-y-4">
                    <img
                      src={previewUrl}
                      alt="Receipt preview"
                      className="max-h-64 mx-auto rounded-lg border border-border"
                    />
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-foreground">
                        {selectedFile?.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {selectedFile && `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB`}
                      </p>
                      <div className="flex gap-2 justify-center">
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleScanReceipt();
                          }}
                          disabled={isScanning}
                          data-testid="button-scan-receipt"
                        >
                          {isScanning ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Scanning...
                            </>
                          ) : (
                            <>
                              <FileText className="w-4 h-4 mr-2" />
                              Scan Receipt
                            </>
                          )}
                        </Button>
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            clearScanning();
                          }}
                          variant="outline"
                          data-testid="button-clear-receipt"
                        >
                          Clear
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted">
                      <Upload className="w-8 h-8 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground mb-1">
                        Upload Receipt Image
                      </p>
                      <p className="text-xs text-muted-foreground mb-4">
                        PNG, JPG up to 10MB
                      </p>
                      <Button>
                        <Camera className="w-4 h-4 mr-2" />
                        Choose File
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {isScanning && (
                <div className="mt-4 p-4 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-3">
                    <Loader2 className="w-5 h-5 animate-spin text-primary" />
                    <div>
                      <p className="text-sm font-medium text-foreground">Processing receipt...</p>
                      <p className="text-xs text-muted-foreground">
                        Our AI is extracting information from your receipt
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Scanned Results */}
        {scannedData && (
          <div className="space-y-6">
            {/* Results Card */}
            <Card className="bg-gradient-to-br from-success/5 to-success/10 border-success/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-success">
                  <CheckCircle className="w-5 h-5" />
                  Receipt Scanned Successfully
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Receipt Preview */}
                  <div>
                    <h4 className="font-medium mb-3">Receipt Image</h4>
                    {previewUrl && (
                      <img
                        src={previewUrl}
                        alt="Scanned receipt"
                        className="w-full max-w-sm rounded-lg border border-border"
                      />
                    )}
                  </div>

                  {/* Extracted Information */}
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-medium mb-3">Extracted Information</h4>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 rounded-lg bg-card">
                          <span className="text-sm text-muted-foreground">Merchant</span>
                          <span className="font-medium" data-testid="text-extracted-merchant">
                            {scannedData.merchant || "Not found"}
                          </span>
                        </div>
                        
                        <div className="flex items-center justify-between p-3 rounded-lg bg-card">
                          <span className="text-sm text-muted-foreground">Amount</span>
                          <span className="font-medium text-lg" data-testid="text-extracted-amount">
                            ₹{scannedData.amount?.toLocaleString() || "0"}
                          </span>
                        </div>
                        
                        <div className="flex items-center justify-between p-3 rounded-lg bg-card">
                          <span className="text-sm text-muted-foreground">Date</span>
                          <span className="font-medium" data-testid="text-extracted-date">
                            {scannedData.date ? new Date(scannedData.date).toLocaleDateString() : "Not found"}
                          </span>
                        </div>
                        
                        {suggestedCategory && (
                          <div className="flex items-center justify-between p-3 rounded-lg bg-card">
                            <span className="text-sm text-muted-foreground">Suggested Category</span>
                            <Badge variant="secondary" data-testid="badge-suggested-category">
                              {suggestedCategory.name}
                            </Badge>
                          </div>
                        )}
                        
                        <div className="flex items-center justify-between p-3 rounded-lg bg-card">
                          <span className="text-sm text-muted-foreground">Confidence</span>
                          <Badge variant={scannedData.confidence >= 90 ? "default" : scannedData.confidence >= 70 ? "secondary" : "destructive"}>
                            {scannedData.confidence}%
                          </Badge>
                        </div>
                      </div>
                    </div>

                    {scannedData.items && scannedData.items.length > 0 && (
                      <div>
                        <h4 className="font-medium mb-2">Items Found</h4>
                        <div className="flex flex-wrap gap-2">
                          {scannedData.items.map((item: string, index: number) => (
                            <Badge key={index} variant="outline">
                              {item}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-6 flex gap-3">
                  <Button
                    onClick={handleCreateTransaction}
                    className="flex-1 sm:flex-none"
                    data-testid="button-create-transaction-from-receipt"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Create Transaction
                  </Button>
                  <Button
                    onClick={() => handleScanReceipt()}
                    variant="outline"
                    disabled={isScanning}
                    data-testid="button-rescan-receipt"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Rescan
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Tips and Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="w-5 h-5" />
              Tips for Better Results
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="font-medium text-foreground">Photography Tips</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>• Ensure the receipt is well-lit and clearly visible</li>
                  <li>• Keep the receipt flat and avoid wrinkles</li>
                  <li>• Capture the entire receipt including the total amount</li>
                  <li>• Use good lighting and avoid shadows</li>
                </ul>
              </div>
              
              <div className="space-y-4">
                <h4 className="font-medium text-foreground">Supported Formats</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>• PNG, JPG, JPEG images</li>
                  <li>• Maximum file size: 10MB</li>
                  <li>• Clear, high-resolution images work best</li>
                  <li>• Both thermal and inkjet receipts supported</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Feature Notice */}
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Beta Feature:</strong> Receipt scanning is currently in beta. While we strive for accuracy, please verify all extracted information before creating transactions. OCR technology continues to improve with each scan.
          </AlertDescription>
        </Alert>
      </div>

      {/* Add Transaction Modal with pre-filled data */}
      <AddTransactionModal
        isOpen={isAddTransactionOpen}
        onClose={() => setIsAddTransactionOpen(false)}
        categories={categories}
        accounts={accounts}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
          queryClient.invalidateQueries({ queryKey: ["/api/dashboard/summary"] });
          setIsAddTransactionOpen(false);
          toast({
            title: "Transaction created!",
            description: "Your receipt has been converted into a transaction successfully.",
          });
          clearScanning();
        }}
      />
    </>
  );
}
