import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { Switch } from "@/components/ui/switch";
import { 
  Settings, 
  Users, 
  Shield, 
  Plus, 
  Edit, 
  Trash2, 
  UserPlus,
  Lock,
  Key
} from "lucide-react";
import { useI18n } from "@/contexts/I18nContext";
import LanguageToggle from "./LanguageToggle";

interface User {
  id: string;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  isAdmin: boolean;
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
}

interface Group {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  memberCount: number;
  createdAt: string;
}

interface AdminSettingsProps {
  onClose?: () => void;
}

export default function AdminSettings({ onClose }: AdminSettingsProps) {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState("users");
  const [showUserDialog, setShowUserDialog] = useState(false);
  const [showGroupDialog, setShowGroupDialog] = useState(false);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editingGroup, setEditingGroup] = useState<Group | null>(null);

  // Mock data
  const mockUsers: User[] = [
    {
      id: "1",
      username: "admin",
      email: "admin@example.com",
      firstName: "System",
      lastName: "Administrator",
      isAdmin: true,
      isActive: true,
      lastLogin: "2024-01-15 14:30:00",
      createdAt: "2024-01-01 00:00:00"
    },
    {
      id: "2",
      username: "security_user",
      email: "security@example.com",
      firstName: "Security",
      lastName: "Officer",
      isAdmin: false,
      isActive: true,
      lastLogin: "2024-01-15 09:15:00",
      createdAt: "2024-01-02 10:00:00"
    }
  ];

  const mockGroups: Group[] = [
    {
      id: "1",
      name: "Administrators",
      description: "Full system access",
      isActive: true,
      memberCount: 1,
      createdAt: "2024-01-01 00:00:00"
    },
    {
      id: "2",
      name: "Security Team",
      description: "Access to surveillance cameras",
      isActive: true,
      memberCount: 3,
      createdAt: "2024-01-02 10:00:00"
    }
  ];

  const handleCreateUser = () => {
    setEditingUser(null);
    setShowUserDialog(true);
  };

  const handleEditUser = (user: User) => {
    setEditingUser(user);
    setShowUserDialog(true);
  };

  const handleCreateGroup = () => {
    setEditingGroup(null);
    setShowGroupDialog(true);
  };

  const handleEditGroup = (group: Group) => {
    setEditingGroup(group);
    setShowGroupDialog(true);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Settings className="w-6 h-6" />
          <h1 className="text-2xl font-bold">{t('admin.settings')}</h1>
        </div>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          {onClose && (
            <Button variant="outline" onClick={onClose} data-testid="button-close-settings">
              {t('actions.cancel')}
            </Button>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="users" className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            {t('admin.userManagement')}
          </TabsTrigger>
          <TabsTrigger value="groups" className="flex items-center gap-2">
            <Shield className="w-4 h-4" />
            {t('admin.groupManagement')}
          </TabsTrigger>
          <TabsTrigger value="security" className="flex items-center gap-2">
            <Lock className="w-4 h-4" />
            {t('admin.changePassword')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">{t('admin.userManagement')}</h2>
            <Button onClick={handleCreateUser} data-testid="button-create-user">
              <UserPlus className="w-4 h-4 mr-2" />
              {t('admin.createUser')}
            </Button>
          </div>

          <div className="grid gap-4">
            {mockUsers.map((user) => (
              <Card key={user.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div>
                        <h3 className="font-semibold">{user.username}</h3>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                        {(user.firstName || user.lastName) && (
                          <p className="text-sm">{user.firstName} {user.lastName}</p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        {user.isAdmin && (
                          <Badge variant="default">{t('user.isAdmin')}</Badge>
                        )}
                        <Badge variant={user.isActive ? "default" : "secondary"}>
                          {user.isActive ? t('user.isActive') : 'Inactive'}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditUser(user)}
                        data-testid={`button-edit-user-${user.id}`}
                      >
                        <Edit className="w-4 h-4 mr-1" />
                        {t('actions.edit')}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => console.log('Delete user:', user.id)}
                        data-testid={`button-delete-user-${user.id}`}
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        {t('actions.delete')}
                      </Button>
                    </div>
                  </div>
                  {user.lastLogin && (
                    <p className="text-xs text-muted-foreground mt-2">
                      {t('user.lastLogin')}: {user.lastLogin}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="groups" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">{t('admin.groupManagement')}</h2>
            <Button onClick={handleCreateGroup} data-testid="button-create-group">
              <Plus className="w-4 h-4 mr-2" />
              {t('admin.createGroup')}
            </Button>
          </div>

          <div className="grid gap-4">
            {mockGroups.map((group) => (
              <Card key={group.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold">{group.name}</h3>
                      {group.description && (
                        <p className="text-sm text-muted-foreground">{group.description}</p>
                      )}
                      <p className="text-sm mt-1">
                        {group.memberCount} {t('group.members')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={group.isActive ? "default" : "secondary"}>
                        {group.isActive ? t('group.isActive') : 'Inactive'}
                      </Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditGroup(group)}
                        data-testid={`button-edit-group-${group.id}`}
                      >
                        <Edit className="w-4 h-4 mr-1" />
                        {t('actions.edit')}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => console.log('Manage permissions:', group.id)}
                        data-testid={`button-permissions-group-${group.id}`}
                      >
                        <Shield className="w-4 h-4 mr-1" />
                        {t('admin.managePermissions')}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="security" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">{t('admin.changePassword')}</h2>
            <Button
              onClick={() => setShowPasswordDialog(true)}
              data-testid="button-change-password"
            >
              <Key className="w-4 h-4 mr-2" />
              {t('admin.changePassword')}
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{t('admin.changePassword')}</CardTitle>
              <CardDescription>
                Update your account password to maintain security
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Click the button above to change your password
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* User Dialog */}
      <Dialog open={showUserDialog} onOpenChange={setShowUserDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingUser ? t('admin.editUser') : t('admin.createUser')}
            </DialogTitle>
            <DialogDescription>
              {editingUser ? 'Update user information' : 'Create a new user account'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="username">{t('user.username')}</Label>
              <Input
                id="username"
                defaultValue={editingUser?.username}
                data-testid="input-username"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">{t('user.email')}</Label>
              <Input
                id="email"
                type="email"
                defaultValue={editingUser?.email}
                data-testid="input-email"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="firstName">{t('user.firstName')}</Label>
                <Input
                  id="firstName"
                  defaultValue={editingUser?.firstName}
                  data-testid="input-firstName"
                />
              </div>
              <div>
                <Label htmlFor="lastName">{t('user.lastName')}</Label>
                <Input
                  id="lastName"
                  defaultValue={editingUser?.lastName}
                  data-testid="input-lastName"
                />
              </div>
            </div>
            {!editingUser && (
              <>
                <div className="grid gap-2">
                  <Label htmlFor="password">{t('user.password')}</Label>
                  <Input
                    id="password"
                    type="password"
                    data-testid="input-password"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="confirmPassword">{t('user.confirmPassword')}</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    data-testid="input-confirmPassword"
                  />
                </div>
              </>
            )}
            <div className="flex items-center space-x-2">
              <Switch
                id="isAdmin"
                defaultChecked={editingUser?.isAdmin}
                data-testid="switch-isAdmin"
              />
              <Label htmlFor="isAdmin">{t('user.isAdmin')}</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="isActive"
                defaultChecked={editingUser?.isActive ?? true}
                data-testid="switch-isActive"
              />
              <Label htmlFor="isActive">{t('user.isActive')}</Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowUserDialog(false)}
              data-testid="button-cancel-user"
            >
              {t('actions.cancel')}
            </Button>
            <Button
              onClick={() => {
                console.log('Save user');
                setShowUserDialog(false);
              }}
              data-testid="button-save-user"
            >
              {t('actions.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Group Dialog */}
      <Dialog open={showGroupDialog} onOpenChange={setShowGroupDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingGroup ? t('admin.editGroup') : t('admin.createGroup')}
            </DialogTitle>
            <DialogDescription>
              {editingGroup ? 'Update group information' : 'Create a new user group'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="groupName">{t('group.name')}</Label>
              <Input
                id="groupName"
                defaultValue={editingGroup?.name}
                data-testid="input-groupName"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="groupDescription">{t('group.description')}</Label>
              <Textarea
                id="groupDescription"
                defaultValue={editingGroup?.description}
                data-testid="input-groupDescription"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="groupIsActive"
                defaultChecked={editingGroup?.isActive ?? true}
                data-testid="switch-groupIsActive"
              />
              <Label htmlFor="groupIsActive">{t('group.isActive')}</Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowGroupDialog(false)}
              data-testid="button-cancel-group"
            >
              {t('actions.cancel')}
            </Button>
            <Button
              onClick={() => {
                console.log('Save group');
                setShowGroupDialog(false);
              }}
              data-testid="button-save-group"
            >
              {t('actions.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Password Change Dialog */}
      <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('admin.changePassword')}</DialogTitle>
            <DialogDescription>
              Enter your current password and choose a new one
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="currentPassword">Current Password</Label>
              <Input
                id="currentPassword"
                type="password"
                data-testid="input-currentPassword"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="newPassword">New Password</Label>
              <Input
                id="newPassword"
                type="password"
                data-testid="input-newPassword"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="confirmNewPassword">Confirm New Password</Label>
              <Input
                id="confirmNewPassword"
                type="password"
                data-testid="input-confirmNewPassword"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowPasswordDialog(false)}
              data-testid="button-cancel-password"
            >
              {t('actions.cancel')}
            </Button>
            <Button
              onClick={() => {
                console.log('Change password');
                setShowPasswordDialog(false);
              }}
              data-testid="button-save-password"
            >
              {t('actions.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}