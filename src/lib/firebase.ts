import { initializeApp } from 'firebase/app'
import { GoogleAuthProvider, getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// 接続設定は .env.local（手元）と GitHub の Variables（公開版）から Vite が渡す。
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

const app = initializeApp(firebaseConfig)

// ログインの窓口と、Googleでログインする指定。App.tsx から使う。
export const auth = getAuth(app)
export const googleProvider = new GoogleAuthProvider()

// 作品を保存するデータベース（Firestore）の入口。animeRepository.ts から使う。
export const db = getFirestore(app)
