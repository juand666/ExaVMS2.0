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
import AddHostDialog from "./AddHostDialog";
import ThemeToggle from "./ThemeToggle";
import StatusIndicator from "./StatusIndicator";

//todo: remove mock functionality
const mockHosts = [
  {
    id: 'ava',
    name: 'Avellaneda',
    baseUrl: 'https://ava:8971',
    status: 'online' as const,
    cameraCount: 12,
  },
  {
    id: 'hel',
    name: 'Helios',
    baseUrl: 'https://hel:8971',
    status: 'warning' as const,
    cameraCount: 8,
    lastSeen: '2 minutes ago',
  },
  {
    id: 'off',
    name: 'Offline Server',
    baseUrl: 'https://offline:8971',
    status: 'offline' as const,
    cameraCount: 0,
    lastSeen: '1 hour ago',
  },
];

const mockCameras = [
  {
    id: 'cam1',
    hostId: 'ava',
    hostName: 'Avellaneda',
    cameraName: 'Front Door',
    status: 'online' as const,
    kind: 'live_hls' as const,
  },
  {
    id: 'cam2',
    hostId: 'ava',
    hostName: 'Avellaneda',
    cameraName: 'Parking Lot',
    status: 'online' as const,
    kind: 'live_jpeg' as const,
  },
  {
    id: 'cam3',
    hostId: 'hel',
    hostName: 'Helios',
    cameraName: 'Back Yard',
    status: 'loading' as const,
    kind: 'live_hls' as const,
  },
  {
    id: 'cam4',
    hostId: 'hel',
    hostName: 'Helios',
    cameraName: 'Side Gate',
    status: 'error' as const,
    kind: 'live_hls' as const,
  },
];

const mockViews = [
  { id: '1', name: 'Security Overview', cameraCount: 4, isPublic: false },
  { id: '2', name: 'Parking Monitor', cameraCount: 2, isPublic: true },
  { id: '3', name: 'Perimeter Check', cameraCount: 6, isPublic: false },
];

type ViewType = "dashboard" | "hosts" | "cameras" | "views";

export default function SurveillanceApp() {
  const [currentView, setCurrentView] = useState<ViewType>("dashboard");
  const [showAddHostDialog, setShowAddHostDialog] = useState(false);
  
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
              <h1 className="text-2xl font-bold">Frigate Servers</h1>
              <Button onClick={() => setShowAddHostDialog(true)} data-testid="button-add-host">
                <Plus className="w-4 h-4 mr-2" />
                Add Server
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
            <h1 className="text-2xl font-bold">All Cameras</h1>
            <CameraGrid cameras={mockCameras} title="All Available Cameras" />
          </div>
        );
      
      case "views":
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold">Saved Views</h1>
              <Button data-testid="button-create-view">
                <Plus className="w-4 h-4 mr-2" />
                Create View
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {mockViews.map((view) => (
                <div key={view.id} className="border rounded-lg p-4 hover-elevate" data-testid={`view-card-${view.id}`}>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold">{view.name}</h3>
                    {view.isPublic && <Badge variant="secondary">Public</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">
                    {view.cameraCount} cameras
                  </p>
                  <Button size="sm" className="w-full" data-testid={`button-open-view-${view.id}`}>
                    <Eye className="w-4 h-4 mr-2" />
                    Open View
                  </Button>
                </div>
              ))}
            </div>
          </div>
        );
      
      default:
        return (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold">Security Dashboard</h1>
            
            {/* Status Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Active Servers</p>
                    <p className="text-2xl font-bold">{onlineHosts}/{mockHosts.length}</p>
                  </div>
                  <Server className="w-8 h-8 text-muted-foreground" />
                </div>
              </div>
              
              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Cameras</p>
                    <p className="text-2xl font-bold">{totalCameras}</p>
                  </div>
                  <Camera className="w-8 h-8 text-muted-foreground" />
                </div>
              </div>
              
              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Active Views</p>
                    <p className="text-2xl font-bold">{mockViews.length}</p>
                  </div>
                  <Eye className="w-8 h-8 text-muted-foreground" />
                </div>
              </div>
            </div>
            
            {/* Main Camera Grid */}
            <CameraGrid 
              cameras={mockCameras} 
              title="Live Surveillance" 
              editable={true}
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
                <SidebarGroupLabel>Surveillance System</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    <SidebarMenuItem>
                      <SidebarMenuButton 
                        onClick={() => setCurrentView("dashboard")}
                        data-testid="nav-dashboard"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Dashboard</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                      <SidebarMenuButton 
                        onClick={() => setCurrentView("hosts")}
                        data-testid="nav-hosts"
                      >
                        <Server className="w-4 h-4" />
                        <span>Servers</span>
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
                        <span>Cameras</span>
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
                        <span>Saved Views</span>
                        <Badge variant="outline" className="ml-auto">
                          {mockViews.length}
                        </Badge>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
              
              {/* Host Status List */}
              <SidebarGroup>
                <SidebarGroupLabel>Server Status</SidebarGroupLabel>
                <SidebarGroupContent>
                  <div className="space-y-2 px-2">
                    {mockHosts.map((host) => (
                      <div key={host.id} className="flex items-center justify-between text-sm">
                        <span className="truncate">{host.name}</span>
                        <StatusIndicator status={host.status} />
                      </div>
                    ))}
                  </div>
                </SidebarGroupContent>
              </SidebarGroup>
            </SidebarContent>
          </Sidebar>
          
          <div className="flex flex-col flex-1">
            {/* Header */}
            <header className="flex items-center justify-between p-4 border-b">
              <div className="flex items-center gap-4">
                <SidebarTrigger data-testid="button-sidebar-toggle" />
                <h1 className="text-lg font-semibold">Frigate MultiView</h1>
              </div>
              
              <div className="flex items-center gap-2">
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
              {renderMainContent()}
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