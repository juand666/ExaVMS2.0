export type Locale = 'en' | 'es';

export const translations = {
  en: {
    // Header
    'header.title': 'Frigate MultiView',
    
    // Navigation
    'nav.dashboard': 'Dashboard',
    'nav.hosts': 'Servers',
    'nav.cameras': 'Cameras',
    'nav.views': 'Saved Views',
    'nav.events': 'Events',
    'nav.recordings': 'Recordings',
    
    // Dashboard
    'dashboard.title': 'Security Dashboard',
    'dashboard.activeServers': 'Active Servers',
    'dashboard.totalCameras': 'Total Cameras',
    'dashboard.activeViews': 'Active Views',
    'dashboard.liveTitle': 'Live Surveillance',
    
    // Servers
    'servers.title': 'Frigate Servers',
    'servers.addServer': 'Add Server',
    'servers.active': 'Active',
    'servers.inactive': 'Inactive',
    'servers.lastSeen': 'Last seen',
    'servers.cameras': 'cameras',
    'servers.camera': 'camera',
    'servers.showCameras': 'Show Cameras',
    'servers.hideCameras': 'Hide Cameras',
    
    // Cameras
    'cameras.title': 'All Cameras',
    'cameras.allAvailable': 'All Available Cameras',
    'cameras.addCamera': 'Add Camera',
    'cameras.addFirst': 'Add First Camera',
    'cameras.noAdded': 'No Cameras Added',
    'cameras.startAdding': 'Start by adding cameras from your connected Frigate servers to create your view.',
    'cameras.dropHere': 'Drop camera here',
    'cameras.slots': 'slots',
    
    // Views
    'views.title': 'Saved Views',
    'views.createView': 'Create View',
    'views.openView': 'Open View',
    'views.public': 'Public',
    
    // Actions
    'actions.edit': 'Edit',
    'actions.save': 'Save',
    'actions.share': 'Share',
    'actions.cancel': 'Cancel',
    'actions.delete': 'Delete',
    'actions.settings': 'Settings',
    'actions.retry': 'Retry',
    
    // Add Host Dialog
    'addHost.title': 'Add Frigate Server',
    'addHost.description': 'Connect to a new Frigate server to access its cameras and events.',
    'addHost.name': 'Name',
    'addHost.nameExample': 'e.g., Main Office',
    'addHost.url': 'Server URL',
    'addHost.urlExample': 'https://frigate.example.com:8971',
    'addHost.headers': 'Authentication Headers (Optional)',
    'addHost.headersExample': '{ "Authorization": "Bearer token", "Cookie": "session=..." }',
    'addHost.headersHint': 'JSON format for custom headers if needed',
    'addHost.addServer': 'Add Server',
    'addHost.validationError': 'Validation Error',
    'addHost.nameRequired': 'Name and URL are required',
    'addHost.success': 'Host Added',
    'addHost.successMessage': 'Successfully added',
    'addHost.error': 'Error',
    'addHost.errorMessage': 'Failed to add host. Please check the connection.',
    
    // Status
    'status.online': 'Online',
    'status.offline': 'Offline',
    'status.warning': 'Warning',
    'status.error': 'Error',
    'status.loading': 'Loading',
    
    // Camera Types
    'cameraType.live': 'Live Stream',
    'cameraType.liveShort': 'Live',
    'cameraType.offline': 'Camera Offline',
    'cameraType.error': 'Connection Error',
    
    // Sidebar
    'sidebar.surveillanceSystem': 'Surveillance System',
    'sidebar.serverStatus': 'Server Status',
    'sidebar.serversAndCameras': 'Servers & Cameras',
    
    // Admin & Settings
    'admin.settings': 'Settings',
    'admin.changePassword': 'Change Password',
    'admin.userManagement': 'User Management',
    'admin.groupManagement': 'Group Management',
    'admin.language': 'Language',
    'admin.english': 'English',
    'admin.spanish': 'Spanish',
    'admin.createUser': 'Create User',
    'admin.editUser': 'Edit User',
    'admin.deleteUser': 'Delete User',
    'admin.createGroup': 'Create Group',
    'admin.editGroup': 'Edit Group',
    'admin.deleteGroup': 'Delete Group',
    'admin.assignGroups': 'Assign Groups',
    'admin.managePermissions': 'Manage Permissions',
    
    // User Form
    'user.username': 'Username',
    'user.email': 'Email',
    'user.firstName': 'First Name',
    'user.lastName': 'Last Name',
    'user.password': 'Password',
    'user.confirmPassword': 'Confirm Password',
    'user.isAdmin': 'Administrator',
    'user.isActive': 'Active',
    'user.lastLogin': 'Last Login',
    'user.createdAt': 'Created',
    
    // Group Form  
    'group.name': 'Group Name',
    'group.description': 'Description',
    'group.isActive': 'Active',
    'group.members': 'Members',
    'group.permissions': 'Camera Permissions',
  },
  es: {
    // Header
    'header.title': 'Frigate MultiView',
    
    // Navigation
    'nav.dashboard': 'Panel',
    'nav.hosts': 'Servidores',
    'nav.cameras': 'Cámaras',
    'nav.views': 'Vistas Guardadas',
    'nav.events': 'Eventos',
    'nav.recordings': 'Grabaciones',
    
    // Dashboard
    'dashboard.title': 'Panel de Seguridad',
    'dashboard.activeServers': 'Servidores Activos',
    'dashboard.totalCameras': 'Total de Cámaras',
    'dashboard.activeViews': 'Vistas Activas',
    'dashboard.liveTitle': 'Vigilancia en Vivo',
    
    // Servers
    'servers.title': 'Servidores Frigate',
    'servers.addServer': 'Agregar Servidor',
    'servers.active': 'Activo',
    'servers.inactive': 'Inactivo',
    'servers.lastSeen': 'Visto por última vez',
    'servers.cameras': 'cámaras',
    'servers.camera': 'cámara',
    'servers.showCameras': 'Mostrar Cámaras',
    'servers.hideCameras': 'Ocultar Cámaras',
    
    // Cameras
    'cameras.title': 'Todas las Cámaras',
    'cameras.allAvailable': 'Todas las Cámaras Disponibles',
    'cameras.addCamera': 'Agregar Cámara',
    'cameras.addFirst': 'Agregar Primera Cámara',
    'cameras.noAdded': 'Sin Cámaras Agregadas',
    'cameras.startAdding': 'Comience agregando cámaras de sus servidores Frigate conectados para crear su vista.',
    'cameras.dropHere': 'Suelte la cámara aquí',
    'cameras.slots': 'espacios',
    
    // Views
    'views.title': 'Vistas Guardadas',
    'views.createView': 'Crear Vista',
    'views.openView': 'Abrir Vista',
    'views.public': 'Público',
    
    // Actions
    'actions.edit': 'Editar',
    'actions.save': 'Guardar',
    'actions.share': 'Compartir',
    'actions.cancel': 'Cancelar',
    'actions.delete': 'Eliminar',
    'actions.settings': 'Configuración',
    'actions.retry': 'Reintentar',
    
    // Add Host Dialog
    'addHost.title': 'Agregar Servidor Frigate',
    'addHost.description': 'Conéctese a un nuevo servidor Frigate para acceder a sus cámaras y eventos.',
    'addHost.name': 'Nombre',
    'addHost.nameExample': 'ej., Oficina Principal',
    'addHost.url': 'URL del Servidor',
    'addHost.urlExample': 'https://frigate.example.com:8971',
    'addHost.headers': 'Cabeceras de Autenticación (Opcional)',
    'addHost.headersExample': '{ "Authorization": "Bearer token", "Cookie": "session=..." }',
    'addHost.headersHint': 'Formato JSON para cabeceras personalizadas si es necesario',
    'addHost.addServer': 'Agregar Servidor',
    'addHost.validationError': 'Error de Validación',
    'addHost.nameRequired': 'El nombre y la URL son requeridos',
    'addHost.success': 'Servidor Agregado',
    'addHost.successMessage': 'Agregado exitosamente',
    'addHost.error': 'Error',
    'addHost.errorMessage': 'Error al agregar el servidor. Verifique la conexión.',
    
    // Status
    'status.online': 'En línea',
    'status.offline': 'Desconectado',
    'status.warning': 'Advertencia',
    'status.error': 'Error',
    'status.loading': 'Cargando',
    
    // Camera Types
    'cameraType.live': 'Transmisión en Vivo',
    'cameraType.liveShort': 'En Vivo',
    'cameraType.offline': 'Cámara Desconectada',
    'cameraType.error': 'Error de Conexión',
    
    // Sidebar
    'sidebar.surveillanceSystem': 'Sistema de Vigilancia',
    'sidebar.serverStatus': 'Estado del Servidor',
    'sidebar.serversAndCameras': 'Servidores y Cámaras',
    
    // Admin & Settings
    'admin.settings': 'Configuración',
    'admin.changePassword': 'Cambiar Contraseña',
    'admin.userManagement': 'Gestión de Usuarios',
    'admin.groupManagement': 'Gestión de Grupos',
    'admin.language': 'Idioma',
    'admin.english': 'Inglés',
    'admin.spanish': 'Español',
    'admin.createUser': 'Crear Usuario',
    'admin.editUser': 'Editar Usuario',
    'admin.deleteUser': 'Eliminar Usuario',
    'admin.createGroup': 'Crear Grupo',
    'admin.editGroup': 'Editar Grupo',
    'admin.deleteGroup': 'Eliminar Grupo',
    'admin.assignGroups': 'Asignar Grupos',
    'admin.managePermissions': 'Gestionar Permisos',
    
    // User Form
    'user.username': 'Nombre de Usuario',
    'user.email': 'Correo Electrónico',
    'user.firstName': 'Nombre',
    'user.lastName': 'Apellido',
    'user.password': 'Contraseña',
    'user.confirmPassword': 'Confirmar Contraseña',
    'user.isAdmin': 'Administrador',
    'user.isActive': 'Activo',
    'user.lastLogin': 'Último Acceso',
    'user.createdAt': 'Creado',
    
    // Group Form  
    'group.name': 'Nombre del Grupo',
    'group.description': 'Descripción',
    'group.isActive': 'Activo',
    'group.members': 'Miembros',
    'group.permissions': 'Permisos de Cámaras',
  }
} as const;

export type TranslationKey = keyof typeof translations.en;

export function getTranslation(locale: Locale, key: TranslationKey): string {
  const translation = translations[locale]?.[key] || translations.en[key];
  
  if (!translation) {
    console.warn(`Missing translation for key: ${key} in locale: ${locale}`);
    return key;
  }
  
  return translation;
}

// Simple interpolation helper
export function interpolate(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return String(params[key] || match);
  });
}