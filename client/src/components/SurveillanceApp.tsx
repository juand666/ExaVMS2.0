import { useState } from "react";
import { ThemeProvider } from "next-themes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  SidebarProvider, 
  Sidebar, 
  SidebarContent, 
  SidebarGroup, 
  SidebarGroupContent, 
  SidebarGroupLabel, 
  SidebarMenu, 
  SidebarMenuButton, 
  SidebarMenuItem,
  SidebarTrigger
} from "@/components/ui/sidebar";
import { 
  Server, 
  Camera, 
  Eye, 
  Plus, 
  Settings,
  User,
  LogOut
} from "lucide-react";
import HostCard from "./HostCard";
import CameraGrid from "./CameraGrid";
import DragDropGrid from "./DragDropGrid";
import AddHostDialog from "./AddHostDialog";
import ThemeToggle from "./ThemeToggle";
import LanguageToggle from "./LanguageToggle";
import StatusIndicator from "./StatusIndicator";
import ServerTree from "./ServerTree";
import AdminSettings from "./AdminSettings";
import { I18nProvider, useI18n } from "@/contexts/I18nContext";

//todo: remove mock functionality
const mockHosts = [
  {
    id: 'ava',
    name: 'Avellaneda',
    baseUrl: 'https://ava:8971',
    status: 'online' as const,
    cameraCount: 12,
    cameras: [
      { id: 'cam1', name: 'Front Door', status: 'online' as const, kind: 'live_hls' as const },
      { id: 'cam2', name: 'Parking Lot', status: 'online' as const, kind: 'live_jpeg' as const },
      { id: 'cam3', name: 'Reception', status: 'loading' as const, kind: 'live_hls' as const },
      { id: 'cam4', name: 'Emergency Exit', status: 'online' as const, kind: 'event_hls' as const },
    ],
  },
  {
    id: 'hel',
    name: 'Helios',
    baseUrl: 'https://hel:8971',
    status: 'warning' as const,
    cameraCount: 8,
    lastSeen: '2 minutes ago',
    cameras: [
      { id: 'cam5', name: 'Back Yard', status: 'loading' as const, kind: 'live_hls' as const },
      { id: 'cam6', name: 'Side Gate', status: 'error' as const, kind: 'live_hls' as const },
      { id: 'cam7', name: 'Warehouse', status: 'online' as const, kind: 'live_jpeg' as const },
      { id: 'cam8', name: 'Loading Dock', status: 'offline' as const, kind: 'mosaic' as const },
    ],
  },
  {
    id: 'off',
    name: 'Offline Server',
    baseUrl: 'https://offline:8971',
    status: 'offline' as const,
    cameraCount: 0,
    lastSeen: '1 hour ago',
    cameras: [],
  },
];

// Generate unified camera list from hosts
const getAllCameras = () => {
  const cameras: any[] = [];
  mockHosts.forEach(host => {
    host.cameras.forEach(camera => {
      cameras.push({
        id: camera.id,
        hostId: host.id,
        hostName: host.name,
        cameraName: camera.name,
        status: camera.status,
        kind: camera.kind,
      });
    });
  });
  return cameras;
};

const mockCameras = getAllCameras();

const mockViews = [
  { id: '1', name: 'Security Overview', cameraCount: 4, isPublic: false },
  { id: '2', name: 'Parking Monitor', cameraCount: 2, isPublic: true },
  { id: '3', name: 'Perimeter Check', cameraCount: 6, isPublic: false },
];

type ViewType = "dashboard" | "hosts" | "cameras" | "views";

function SurveillanceAppContent() {
  const { t } = useI18n();
  const [currentView, setCurrentView] = useState<ViewType>("dashboard");
  const [showAddHostDialog, setShowAddHostDialog] = useState(false);
  const [selectedCameras, setSelectedCameras] = useState<Set<string>>(new Set());
  const [isGridEditing, setIsGridEditing] = useState(false);
  const [showAdminSettings, setShowAdminSettings] = useState(false);
  
  const onlineHosts = mockHosts.filter(h => h.status === 'online').length;
  const totalCameras = mockHosts.reduce((sum, h) => sum + h.cameraCount, 0);
  
  const sidebarStyle = {
    "--sidebar-width": "20rem",
    "--sidebar-width-icon": "4rem",
  };

  const renderMainContent = () => {
    switch (currentView) {
      case "hosts":
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold">{t('servers.title')}</h1>
              <Button onClick={() => setShowAddHostDialog(true)} data-testid="button-add-host">
                <Plus className="w-4 h-4 mr-2" />
                {t('servers.addServer')}
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {mockHosts.map((host) => (
                <HostCard key={host.id} {...host} />
              ))}
            </div>
          </div>
        );
      
      case "cameras":
        return (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold">{t('cameras.title')}</h1>
            <CameraGrid cameras={mockCameras} title={t('cameras.allAvailable')} />
          </div>
        );
      
      case "views":
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold">{t('views.title')}</h1>
              <Button data-testid="button-create-view">
                <Plus className="w-4 h-4 mr-2" />
                {t('views.createView')}
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {mockViews.map((view) => (
                <div key={view.id} className="border rounded-lg p-4 hover-elevate" data-testid={`view-card-${view.id}`}>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold">{view.name}</h3>
                    {view.isPublic && <Badge variant="secondary">{t('views.public')}</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">
                    {view.cameraCount} {t('servers.cameras')}
                  </p>
                  <Button size="sm" className="w-full" data-testid={`button-open-view-${view.id}`}>
                    <Eye className="w-4 h-4 mr-2" />
                    {t('views.openView')}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        );
      
      default:
        return (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold">{t('dashboard.title')}</h1>
            
            {/* Status Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{t('dashboard.activeServers')}</p>
                    <p className="text-2xl font-bold">{onlineHosts}/{mockHosts.length}</p>
                  </div>
                  <Server className="w-8 h-8 text-muted-foreground" />
                </div>
              </div>
              
              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{t('dashboard.totalCameras')}</p>
                    <p className="text-2xl font-bold">{totalCameras}</p>
                  </div>
                  <Camera className="w-8 h-8 text-muted-foreground" />
                </div>
              </div>
              
              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{t('dashboard.activeViews')}</p>
                    <p className="text-2xl font-bold">{mockViews.length}</p>
                  </div>
                  <Eye className="w-8 h-8 text-muted-foreground" />
                </div>
              </div>
            </div>
            
            {/* Main Camera Grid with Drag & Drop */}
            <DragDropGrid 
              cameras={mockCameras} 
              title={t('dashboard.liveTitle')} 
              editable={true}
              isEditing={isGridEditing}
              onEditingChange={setIsGridEditing}
              onSave={() => console.log('View saved')}
              onShare={() => console.log('View shared')}
              onAddCamera={() => console.log('Add camera')}
            />
          </div>
        );
    }
  };

  return (
    <ThemeProvider attribute="class" defaultTheme="dark">
      <SidebarProvider style={sidebarStyle as React.CSSProperties}>
        <div className="flex h-screen w-full">
          <Sidebar>
            <SidebarContent>
              <SidebarGroup>
                <SidebarGroupLabel>{t('sidebar.surveillanceSystem')}</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    <SidebarMenuItem>
                      <SidebarMenuButton 
                        onClick={() => setCurrentView("dashboard")}
                        data-testid="nav-dashboard"
                      >
                        <Eye className="w-4 h-4" />
                        <span>{t('nav.dashboard')}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton 
                        onClick={() => setCurrentView("hosts")}
                        data-testid="nav-hosts"
                      >
                        <Server className="w-4 h-4" />
                        <span>{t('nav.hosts')}</span>
                        <Badge variant="outline" className="ml-auto">
                          {mockHosts.length}
                        </Badge>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton 
                        onClick={() => setCurrentView("cameras")}
                        data-testid="nav-cameras"
                      >
                        <Camera className="w-4 h-4" />
                        <span>{t('nav.cameras')}</span>
                        <Badge variant="outline" className="ml-auto">
                          {totalCameras}
                        </Badge>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton 
                        onClick={() => setCurrentView("views")}
                        data-testid="nav-views"
                      >
                        <Eye className="w-4 h-4" />
                        <span>{t('nav.views')}</span>
                        <Badge variant="outline" className="ml-auto">
                          {mockViews.length}
                        </Badge>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton 
                        onClick={() => setShowAdminSettings(true)}
                        data-testid="nav-settings"
                      >
                        <Settings className="w-4 h-4" />
                        <span>{t('admin.settings')}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
              
              {/* Server Tree */}
              <SidebarGroup>
                <SidebarGroupLabel>{t('sidebar.serversAndCameras')}</SidebarGroupLabel>
                <SidebarGroupContent>
                  <ServerTree
                    hosts={mockHosts}
                    selectedCameras={selectedCameras}
                    onCameraSelect={(hostId, cameraId) => {
                      const key = `${hostId}-${cameraId}`;
                      const newSelected = new Set(selectedCameras);
                      if (newSelected.has(key)) {
                        newSelected.delete(key);
                      } else {
                        newSelected.add(key);
                      }
                      setSelectedCameras(newSelected);
                    }}
                    onCameraDragStart={(hostId, cameraId) => console.log('Camera drag started:', hostId, cameraId)}
                  />
                </SidebarGroupContent>
              </SidebarGroup>
            </SidebarContent>
          </Sidebar>
          
          <div className="flex flex-col flex-1">
            {/* Header */}
            <header className="flex items-center justify-between p-4 border-b">
              <div className="flex items-center gap-4">
                <SidebarTrigger data-testid="button-sidebar-toggle" />
                <h1 className="text-lg font-semibold">{t('header.title')}</h1>
              </div>
              
              <div className="flex items-center gap-2">
                <LanguageToggle />
                <ThemeToggle />
                <Button 
                  variant="ghost" 
                  size="icon"
                  data-testid="button-settings"
                >
                  <Settings className="w-4 h-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon"
                  data-testid="button-profile"
                >
                  <User className="w-4 h-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon"
                  data-testid="button-logout"
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            </header>
            
            {/* Main Content */}
            <main className="flex-1 overflow-auto p-6">
              {showAdminSettings ? (
                <AdminSettings onClose={() => setShowAdminSettings(false)} />
              ) : (
                renderMainContent()
              )}
            </main>
          </div>
        </div>
        
        <AddHostDialog
          open={showAddHostDialog}
          onOpenChange={setShowAddHostDialog}
          onSubmit={(data) => console.log('Host submitted:', data)}
        />
      </SidebarProvider>
    </ThemeProvider>
  );
}

export default function SurveillanceApp() {
  return (
    <I18nProvider defaultLocale="en">
      <SurveillanceAppContent />
    </I18nProvider>
  );
}