import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getErrorMessage } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import ErrorMessage from './ErrorMessage';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.5 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h5.9a5.04 5.04 0 0 1-2.19 3.31v2.75h3.54c2.07-1.91 3.25-4.72 3.25-8.3z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.54-2.75c-.98.66-2.24 1.06-3.74 1.06-2.87 0-5.3-1.94-6.17-4.55H2.17v2.84A11 11 0 0 0 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.83 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.17a11 11 0 0 0 0 9.88l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.35c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.17 7.06l3.66 2.84C6.7 7.29 9.13 5.35 12 5.35z"
      />
    </svg>
  );
}

// Facebook login is hidden for now. Backend and firebase.js still support it:
// re-add a button that calls handleClick('facebook') once the Facebook app is set up in Firebase.
const SOCIAL_ERRORS = {
  'auth/operation-not-allowed':
    'This login method is not enabled yet. Turn the provider on in Firebase (see docs/SETUP.md).',
  'auth/popup-blocked': 'The popup was blocked by your browser. Allow popups and try again.',
  'auth/account-exists-with-different-credential':
    'An account with this email already exists. Log in with your original method.',
};

export default function SocialButtons({ onDone }) {
  const { socialLogin } = useAuth();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  async function handleClick(provider) {
    setError('');
    setBusy(provider);
    try {
      await socialLogin(provider);
      onDone();
    } catch (err) {
      // closing the popup is not really an error
      if (err?.code !== 'auth/popup-closed-by-user') {
        setError(SOCIAL_ERRORS[err?.code] || getErrorMessage(err));
      }
    } finally {
      setBusy('');
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-xs uppercase text-muted-foreground">or</span>
        <Separator className="flex-1" />
      </div>
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={!!busy}
        onClick={() => handleClick('google')}
      >
        {busy === 'google' ? <Loader2 className="animate-spin" /> : <GoogleIcon />}
        Continue with Google
      </Button>
      <ErrorMessage>{error}</ErrorMessage>
    </div>
  );
}
