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
import { useI18n } from "@/contexts/I18nContext";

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
  const { t } = useI18n();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.baseUrl.trim()) {
      toast({
        title: t('addHost.validationError'),
        description: t('addHost.nameRequired'),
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
        title: t('addHost.success'),
        description: `${t('addHost.successMessage')} ${formData.name}`,
      });
      
      // Reset form
      setFormData({ name: '', baseUrl: '', headers: '' });
      onOpenChange(false);
    } catch (error) {
      toast({
        title: t('addHost.error'),
        description: t('addHost.errorMessage'),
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
              {t('addHost.title')}
            </DialogTitle>
            <DialogDescription>
              {t('addHost.description')}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="host-name">{t('addHost.name')}</Label>
              <Input
                id="host-name"
                placeholder={t('addHost.nameExample')}
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                data-testid="input-host-name"
              />
            </div>
            
            <div>
              <Label htmlFor="host-url">{t('addHost.url')}</Label>
              <Input
                id="host-url"
                placeholder={t('addHost.urlExample')}
                value={formData.baseUrl}
                onChange={(e) => handleInputChange('baseUrl', e.target.value)}
                data-testid="input-host-url"
              />
            </div>
            
            <div>
              <Label htmlFor="host-headers">{t('addHost.headers')}</Label>
              <Textarea
                id="host-headers"
                placeholder={t('addHost.headersExample')}
                value={formData.headers}
                onChange={(e) => handleInputChange('headers', e.target.value)}
                className="font-mono text-sm"
                rows={3}
                data-testid="input-host-headers"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {t('addHost.headersHint')}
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
              {t('actions.cancel')}
            </Button>
            <Button 
              type="submit" 
              disabled={isLoading}
              data-testid="button-submit-add-host"
            >
              {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {t('addHost.addServer')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}