import { StrictMode } from 'react';
import { useReducer } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/noto-sans-hebrew/400.css';
import '@fontsource/noto-sans-hebrew/500.css';
import '@fontsource/noto-sans-hebrew/700.css';
import './design-tokens.css';
import './styles.css';
import App from './App';
import { askPersistentStorage, useNewerData } from './engine/store';
import { NewerData } from './screens/NewerData';
import { MoveBanner, MoveNotice } from './screens/Move';
import { receiveFromOldAddress } from './engine/move';
import { parentClient, syncEnabled } from './sync/client';
import { cameBackFromSignIn, markPinResetReturn, takeSignInError } from './sync/family';
import { setStartupSignInError } from './screens/FamilySync';
import { startAutoUpload } from './sync/progress';
import { startTestSync } from './sync/tests';
import { Gallery } from './screens/Gallery';

const showGallery = import.meta.env.DEV && location.search.includes('gallery');

let rerender = () => {};

/** The app, unless the stored data is newer than this copy of the app; plus the address-move notices. */
function Root() {
  const [, bump] = useReducer((n: number) => n + 1, 0);
  rerender = bump;
  if (useNewerData()) return <NewerData />;
  return (
    <>
      <MoveBanner />
      <MoveNotice />
      <App />
    </>
  );
}

askPersistentStorage();
// Back from Google sign-in: note a refusal, let the parent client exchange the code, and reopen the parent area.
if (syncEnabled() && /[?&#](code|error)=/.test(location.search + location.hash)) {
  setStartupSignInError(takeSignInError());
  void parentClient();
}
const purpose = cameBackFromSignIn();
if (purpose === 'pin-reset') markPinResetReturn();
if (purpose) history.replaceState({ s: 'parent' }, '');
receiveFromOldAddress(() => rerender());
// A paired child's device uploads its progress (Stage 4); nothing happens on an unpaired device.
startAutoUpload();
// …and keeps its parent-made tests current (and sends finished answers).
startTestSync();
createRoot(document.getElementById('root')!).render(<StrictMode>{showGallery ? <Gallery /> : <Root />}</StrictMode>);
