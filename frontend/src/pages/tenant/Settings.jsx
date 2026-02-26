import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { User, Globe, Shield, Users, Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../lib/auth';
import { useI18n, languageNames } from '../../lib/i18n';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Settings() {
  const { tenantId } = useParams();
  const { user } = useAuth();
  const { language, setLanguage, languages } = useI18n();
  
  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [tenantUsers, setTenantUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchUsers();
    }
  }, [tenantId, user]);

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/users`);
      setTenantUsers(response.data.users || []);
    } catch (error) {
      console.error('Failed to fetch users');
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await axios.put(`${API}/user/profile?name=${encodeURIComponent(name)}`);
      toast.success('Profile updated!');
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="settings-page">
      <div>
        <h1 className="text-3xl font-bold text-white">Settings</h1>
        <p className="text-slate-400 mt-1">Manage your profile and preferences</p>
      </div>

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className="bg-slate-900 border border-slate-800">
          <TabsTrigger value="profile" className="data-[state=active]:bg-cyan-600">
            <User className="w-4 h-4 mr-2" />
            Profile
          </TabsTrigger>
          <TabsTrigger value="language" className="data-[state=active]:bg-cyan-600">
            <Globe className="w-4 h-4 mr-2" />
            Language
          </TabsTrigger>
          <TabsTrigger value="security" className="data-[state=active]:bg-cyan-600">
            <Shield className="w-4 h-4 mr-2" />
            Security
          </TabsTrigger>
          {user?.role === 'admin' && (
            <TabsTrigger value="users" className="data-[state=active]:bg-cyan-600">
              <Users className="w-4 h-4 mr-2" />
              Users
            </TabsTrigger>
          )}
        </TabsList>

        {/* Profile Tab */}
        <TabsContent value="profile">
          <Card className="bg-slate-900 border-slate-800 max-w-lg">
            <CardHeader>
              <CardTitle className="text-white">Profile Information</CardTitle>
              <CardDescription>Update your personal details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="text-slate-300">Name</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-300">Email</Label>
                <Input
                  value={user?.email || ''}
                  disabled
                  className="bg-slate-800 border-slate-700 text-slate-500"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-300">Role</Label>
                <Input
                  value={user?.role || ''}
                  disabled
                  className="bg-slate-800 border-slate-700 text-slate-500 capitalize"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-300">Registration Number</Label>
                <Input
                  value={user?.registration_no || ''}
                  disabled
                  className="bg-slate-800 border-slate-700 text-slate-500 font-mono"
                />
              </div>
              <Button
                onClick={handleSaveProfile}
                disabled={saving}
                className="bg-cyan-600 hover:bg-cyan-500"
              >
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save Changes
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Language Tab */}
        <TabsContent value="language">
          <Card className="bg-slate-900 border-slate-800 max-w-lg">
            <CardHeader>
              <CardTitle className="text-white">Language Preference</CardTitle>
              <CardDescription>Choose your preferred language</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                {languages.map((lang) => (
                  <Button
                    key={lang}
                    variant={language === lang ? 'default' : 'outline'}
                    onClick={() => setLanguage(lang)}
                    className={language === lang 
                      ? 'bg-cyan-600 hover:bg-cyan-500' 
                      : 'border-slate-700 text-white hover:bg-slate-800'}
                  >
                    {languageNames[lang]}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security">
          <Card className="bg-slate-900 border-slate-800 max-w-lg">
            <CardHeader>
              <CardTitle className="text-white">Security Settings</CardTitle>
              <CardDescription>Manage your authentication</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-slate-800 rounded-lg">
                <h4 className="text-white font-medium mb-2">Zero-Knowledge Proof Authentication</h4>
                <p className="text-slate-400 text-sm">
                  Your account uses cryptographic key-pair authentication. 
                  If you lose your private key, use the recovery process.
                </p>
              </div>
              <Button
                variant="outline"
                className="border-amber-500/50 text-amber-400 hover:bg-amber-500/20"
                onClick={() => window.location.href = '/auth'}
              >
                <Shield className="mr-2 h-4 w-4" />
                Re-issue Private Key
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Users Tab (Admin only) */}
        {user?.role === 'admin' && (
          <TabsContent value="users">
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Team Members</CardTitle>
                <CardDescription>Manage users in your organization</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {loadingUsers ? (
                  <div className="py-8 text-center text-slate-500">Loading...</div>
                ) : tenantUsers.length === 0 ? (
                  <div className="py-8 text-center text-slate-500">No users found</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-slate-800">
                        <TableHead className="text-slate-400">Name</TableHead>
                        <TableHead className="text-slate-400">Email</TableHead>
                        <TableHead className="text-slate-400">Role</TableHead>
                        <TableHead className="text-slate-400">Joined</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {tenantUsers.map((u) => (
                        <TableRow key={u.id} className="border-slate-800">
                          <TableCell className="text-white">{u.name}</TableCell>
                          <TableCell className="text-slate-300">{u.email}</TableCell>
                          <TableCell className="text-slate-300 capitalize">{u.role}</TableCell>
                          <TableCell className="text-slate-500">
                            {u.created_at ? new Date(u.created_at).toLocaleDateString() : 'N/A'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
