import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Badge } from '../../components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { 
  User, Globe, Shield, Users, Save, Loader2, Key, AlertTriangle
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../lib/auth';
import { useI18n, languageNames } from '../../lib/i18n';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Settings() {
  const { tenantId } = useParams();
  const { user } = useAuth();
  const { t, language, setLanguage, languages } = useI18n();
  
  const [loading, setLoading] = useState(false);
  const [profileName, setProfileName] = useState(user?.name || '');
  const [tenantUsers, setTenantUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchTenantUsers();
    }
  }, [tenantId, user]);

  const fetchTenantUsers = async () => {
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
    setLoading(true);
    try {
      await axios.put(`${API}/user/profile?name=${encodeURIComponent(profileName)}`);
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="settings-page">
      {/* Header */}
      <div>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-white uppercase">
          {t('settings')}
        </h1>
        <p className="text-neutral-400 mt-1">Manage your profile, language, and security settings</p>
      </div>

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className="bg-neutral-900 border border-white/10">
          <TabsTrigger value="profile" className="data-[state=active]:bg-sky-600" data-testid="tab-profile">
            <User className="w-4 h-4 mr-2" />
            {t('profile')}
          </TabsTrigger>
          <TabsTrigger value="language" className="data-[state=active]:bg-sky-600" data-testid="tab-language">
            <Globe className="w-4 h-4 mr-2" />
            {t('language')}
          </TabsTrigger>
          <TabsTrigger value="security" className="data-[state=active]:bg-sky-600" data-testid="tab-security">
            <Shield className="w-4 h-4 mr-2" />
            {t('security')}
          </TabsTrigger>
          {user?.role === 'admin' && (
            <TabsTrigger value="users" className="data-[state=active]:bg-sky-600" data-testid="tab-users">
              <Users className="w-4 h-4 mr-2" />
              {t('usersRoles')}
            </TabsTrigger>
          )}
        </TabsList>

        {/* Profile Tab */}
        <TabsContent value="profile">
          <Card className="bg-neutral-900/80 border-white/5">
            <CardHeader>
              <CardTitle className="font-heading text-lg flex items-center gap-2">
                <User className="w-5 h-5 text-sky-500" />
                {t('profile')}
              </CardTitle>
              <CardDescription>Update your account information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-neutral-300">Name</Label>
                  <Input
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="bg-black/50 border-white/10 text-white"
                    data-testid="profile-name-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-neutral-300">Email</Label>
                  <Input
                    value={user?.email || ''}
                    disabled
                    className="bg-black/50 border-white/10 text-neutral-500"
                  />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="space-y-1">
                  <Label className="text-neutral-300">Role</Label>
                  <Badge className={user?.role === 'admin' ? 'bg-orange-500' : 'bg-sky-500'}>
                    {user?.role}
                  </Badge>
                </div>
              </div>
              <Button 
                onClick={handleSaveProfile}
                disabled={loading}
                className="bg-sky-600 hover:bg-sky-500"
                data-testid="save-profile-btn"
              >
                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                {t('save')}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Language Tab */}
        <TabsContent value="language">
          <Card className="bg-neutral-900/80 border-white/5">
            <CardHeader>
              <CardTitle className="font-heading text-lg flex items-center gap-2">
                <Globe className="w-5 h-5 text-orange-500" />
                {t('language')}
              </CardTitle>
              <CardDescription>Choose your preferred language</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="text-neutral-300">Display Language</Label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger className="w-64 bg-black/50 border-white/10 text-white" data-testid="language-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-neutral-900 border-white/10">
                    {languages.map(lang => (
                      <SelectItem key={lang} value={lang} className="text-white hover:bg-white/10">
                        {languageNames[lang]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="grid grid-cols-3 gap-4 mt-6">
                {languages.map(lang => (
                  <Card 
                    key={lang}
                    className={`cursor-pointer transition-all ${
                      language === lang 
                        ? 'bg-sky-600/20 border-sky-500' 
                        : 'bg-neutral-800 border-white/10 hover:border-white/30'
                    }`}
                    onClick={() => setLanguage(lang)}
                  >
                    <CardContent className="p-4 text-center">
                      <p className="text-2xl mb-2">{lang === 'en' ? '🇬🇧' : lang === 'si' ? '🇱🇰' : '🇱🇰'}</p>
                      <p className={`font-medium ${language === lang ? 'text-sky-400' : 'text-white'}`}>
                        {languageNames[lang]}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security">
          <Card className="bg-neutral-900/80 border-white/5">
            <CardHeader>
              <CardTitle className="font-heading text-lg flex items-center gap-2">
                <Shield className="w-5 h-5 text-emerald-500" />
                {t('security')}
              </CardTitle>
              <CardDescription>Manage your security settings and sessions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* ZKP Info */}
              <div className="p-4 bg-neutral-800 rounded-sm space-y-3">
                <div className="flex items-center gap-2">
                  <Key className="w-5 h-5 text-orange-500" />
                  <h3 className="font-medium text-white">Zero-Knowledge Proof Authentication</h3>
                </div>
                <p className="text-neutral-400 text-sm">
                  Your account is secured with ZKP authentication. Your private key is never stored on our servers.
                </p>
                <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/50">
                  ZKP Enabled
                </Badge>
              </div>

              {/* Active Sessions (placeholder) */}
              <div className="space-y-3">
                <h3 className="font-medium text-white">Active Sessions</h3>
                <div className="p-4 bg-neutral-800 rounded-sm flex items-center justify-between">
                  <div>
                    <p className="text-white">Current Session</p>
                    <p className="text-neutral-500 text-sm">Started: {new Date().toLocaleString()}</p>
                  </div>
                  <Badge className="bg-emerald-500">Active</Badge>
                </div>
              </div>

              {/* Key Recovery */}
              <Alert className="bg-orange-950/30 border-orange-500/30">
                <AlertTriangle className="h-4 w-4 text-orange-500" />
                <AlertDescription className="text-orange-200">
                  Lost your private key? Use the <a href="/recovery" className="underline">Key Recovery</a> page to generate a new one via OTP verification.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Users & Roles Tab (Admin only) */}
        {user?.role === 'admin' && (
          <TabsContent value="users">
            <Card className="bg-neutral-900/80 border-white/5">
              <CardHeader>
                <CardTitle className="font-heading text-lg flex items-center gap-2">
                  <Users className="w-5 h-5 text-purple-500" />
                  {t('usersRoles')}
                </CardTitle>
                <CardDescription>Manage users in this workspace</CardDescription>
              </CardHeader>
              <CardContent>
                {loadingUsers ? (
                  <div className="flex items-center justify-center h-32">
                    <div className="spinner" />
                  </div>
                ) : (
                  <div className="rounded-sm border border-white/10 overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-white/10 bg-neutral-800">
                          <TableHead className="text-neutral-400">Name</TableHead>
                          <TableHead className="text-neutral-400">Email</TableHead>
                          <TableHead className="text-neutral-400">Role</TableHead>
                          <TableHead className="text-neutral-400">Joined</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {tenantUsers.length > 0 ? (
                          tenantUsers.map((u) => (
                            <TableRow key={u.id} className="border-white/5">
                              <TableCell className="text-white font-medium">{u.name}</TableCell>
                              <TableCell className="text-neutral-400">{u.email}</TableCell>
                              <TableCell>
                                <Badge className={u.role === 'admin' ? 'bg-orange-500' : 'bg-sky-500'}>
                                  {u.role}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-neutral-400 text-sm">
                                {new Date(u.created_at).toLocaleDateString()}
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={4} className="h-24 text-center text-neutral-400">
                              No users found
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
