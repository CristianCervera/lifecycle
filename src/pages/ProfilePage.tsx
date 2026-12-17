import { useRef, useState, type FormEvent } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthProvider';
import { Button } from '../components/ui/Button';
import { Avatar, Card, PageHeader, SectionTitle } from '../components/ui/Card';
import { PasswordField, TextField } from '../components/ui/Field';
import { useToast } from '../components/ui/Toast';
import { useChangePassword, useRemoveAvatar, useUpdateProfile, useUploadAvatar } from '../hooks/queries';
import { useErrorMessage } from '../hooks/useErrorMessage';
import { squareImage } from '../lib/image';
import { isStaff, type User } from '../lib/types';
import { isStrongPassword } from './auth/validation';

/** Profile: photo, personal details and password. */
export function ProfilePage() {
  const { user } = useAuth();
  // The form starts from the signed-in user's data, so it waits until the session is there
  return user ? <Profile key={user.id} user={user} /> : null;
}

function Profile({ user }: { user: User }) {
  const { t } = useTranslation();
  const { setUser } = useAuth();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const updateProfile = useUpdateProfile();
  const changePassword = useChangePassword();
  const upload = useUploadAvatar();
  const remove = useRemoveAvatar();
  const fileInput = useRef<HTMLInputElement>(null);
  const [preparing, setPreparing] = useState(false);

  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const fullName = `${user.firstName} ${user.lastName}`.trim();

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    setPreparing(true);
    try {
      const image = await squareImage(file);
      const { user: u } = await upload.mutateAsync(image);
      setUser(u);
      toast(t('profile.photoSaved'));
    } catch (err) {
      toast(err instanceof Error && err.message === 'NOT_AN_IMAGE' ? t('errors.NOT_AN_IMAGE') : errorMessage(err)!, 'error');
    } finally {
      setPreparing(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const onRemove = () =>
    remove.mutate(undefined, {
      onSuccess: ({ user: u }) => {
        setUser(u);
        toast(t('profile.photoRemoved'));
      },
      onError: (err) => toast(errorMessage(err)!, 'error'),
    });

  const saveProfile = (e: FormEvent) => {
    e.preventDefault();
    if (!firstName.trim()) return;
    updateProfile.mutate(
      { firstName: firstName.trim(), lastName: lastName.trim() },
      {
        onSuccess: ({ user: u }) => {
          setUser(u);
          toast(t('settings.profileSaved'));
        },
        onError: (err) => toast(errorMessage(err)!, 'error'),
      },
    );
  };

  const savePassword = (e: FormEvent) => {
    e.preventDefault();
    if (!isStrongPassword(newPassword)) return;
    changePassword.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          setCurrentPassword('');
          setNewPassword('');
          toast(t('settings.passwordChanged'));
        },
        onError: (err) => toast(errorMessage(err)!, 'error'),
      },
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('profile.title')} subtitle={t('profile.subtitle')} />

      <Card className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
        <div className="relative">
          <Avatar name={fullName} src={user.avatarPath} className="size-28 rounded-full text-3xl" />
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            aria-label={user.avatarPath ? t('profile.changePhoto') : t('profile.addPhoto')}
            className="glass-tint absolute -bottom-1 -right-1 grid size-11 place-items-center rounded-full ring-4 ring-[var(--bg)]"
          >
            <Camera className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex flex-1 flex-col items-center gap-3 text-center sm:items-start sm:text-left">
          <div>
            <p className="font-display text-2xl font-bold">{fullName}</p>
            <p className="text-sm text-muted">{user.email}</p>
          </div>
          <p className="max-w-md text-sm text-muted">{isStaff(user.role) ? t('profile.photoWhoStaff') : t('profile.photoWho')}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button size="sm" loading={preparing || upload.isPending} onClick={() => fileInput.current?.click()}>
              <Camera className="size-4" /> {user.avatarPath ? t('profile.changePhoto') : t('profile.addPhoto')}
            </Button>
            {user.avatarPath && (
              <Button size="sm" variant="ghost" loading={remove.isPending} onClick={onRemove}>
                <Trash2 className="size-4" /> {t('profile.removePhoto')}
              </Button>
            )}
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            className="sr-only"
            tabIndex={-1}
            aria-label={t('profile.choosePhoto')}
            onChange={(e) => void onPhoto(e.target.files?.[0])}
          />
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle className="mb-4">{t('profile.personal')}</SectionTitle>
          <form onSubmit={saveProfile} className="flex flex-col gap-4">
            <TextField label={t('auth.email')} value={user.email} disabled readOnly />
            <div className="grid grid-cols-2 gap-3">
              <TextField label={t('auth.firstName')} autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} error={!firstName.trim() ? t('errors.required') : null} />
              <TextField label={t('auth.lastName')} autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
            </div>
            <Button type="submit" variant="soft" loading={updateProfile.isPending} disabled={!firstName.trim()} className="self-start">
              {t('settings.saveProfile')}
            </Button>
          </form>
        </Card>

        <Card>
          <SectionTitle className="mb-4">{t('settings.security')}</SectionTitle>
          <form onSubmit={savePassword} className="flex flex-col gap-4">
            <PasswordField label={t('settings.currentPassword')} autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
            <PasswordField
              label={t('auth.newPassword')}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              hint={t('auth.passwordHint')}
              error={newPassword && !isStrongPassword(newPassword) ? t('errors.passwordRules') : null}
            />
            <Button type="submit" variant="soft" loading={changePassword.isPending} disabled={!currentPassword || !isStrongPassword(newPassword)} className="self-start">
              {t('settings.changePassword')}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
