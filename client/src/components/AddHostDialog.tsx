import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface AddHostDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit?: (hostData: HostFormData) => void;
}

interface HostFormData {
  name: string;
  baseUrl: string;
  headers?: string;
}

export default function AddHostDialog({
  open,
  onOpenChange,
  onSubmit,
}: AddHostDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<HostFormData>({
    name: '',
    baseUrl: '',
    headers: '',
  });
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.baseUrl.trim()) {
      toast({
        title: "Validation Error",
        description: "Name and URL are required",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      console.log('Adding host:', formData);
      onSubmit?.(formData);
      
      toast({
        title: "Host Added",
        description: `Successfully added ${formData.name}`,
      });
      
      // Reset form
      setFormData({ name: '', baseUrl: '', headers: '' });
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add host. Please check the connection.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field: keyof HostFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid="dialog-add-host">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Add Frigate Server
            </DialogTitle>
            <DialogDescription>
              Connect to a new Frigate server to access its cameras and events.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="host-name">Name</Label>
              <Input
                id="host-name"
                placeholder="e.g., Main Office"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                data-testid="input-host-name"
              />
            </div>
            
            <div>
              <Label htmlFor="host-url">Server URL</Label>
              <Input
                id="host-url"
                placeholder="https://frigate.example.com:8971"
                value={formData.baseUrl}
                onChange={(e) => handleInputChange('baseUrl', e.target.value)}
                data-testid="input-host-url"
              />
            </div>
            
            <div>
              <Label htmlFor="host-headers">Authentication Headers (Optional)</Label>
              <Textarea
                id="host-headers"
                placeholder='{ "Authorization": "Bearer token", "Cookie": "session=..." }'
                value={formData.headers}
                onChange={(e) => handleInputChange('headers', e.target.value)}
                className="font-mono text-sm"
                rows={3}
                data-testid="input-host-headers"
              />
              <p className="text-xs text-muted-foreground mt-1">
                JSON format for custom headers if needed
              </p>
            </div>
          </div>
          
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
              data-testid="button-cancel-add-host"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={isLoading}
              data-testid="button-submit-add-host"
            >
              {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Add Server
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}