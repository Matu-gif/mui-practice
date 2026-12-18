import { collection, deleteDoc, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore'
import { db } from './firebase'

export type AnimeStatus = 'unwatched' | 'watching' | 'completed'

// saving は「Firestoreの保存完了をまだ確認していない」ことを表す（画面で保存中と見分けるため）。
export type Anime = {
  id: string
  title: string
  status: AnimeStatus
  saving: boolean
}

// 保存先は users/{uid}/anime/{animeId}。本人のUIDの下だけを使う。
function animeDoc(uid: string, animeId: string) {
  return doc(db, 'users', uid, 'anime', animeId)
}

// 本人の一覧の変化を受け取り続ける。戻り値を呼ぶと購読をやめる。
export function subscribeAnimeList(
  uid: string,
  onChange: (animeList: Anime[]) => void,
  onError: (error: unknown) => void,
) {
  return onSnapshot(
    collection(db, 'users', uid, 'anime'),
    { includeMetadataChanges: true },
    (snapshot) => {
      onChange(
        snapshot.docs.map((animeSnapshot) => ({
          id: animeSnapshot.id,
          title: animeSnapshot.get('title'),
          status: animeSnapshot.get('status'),
          saving: animeSnapshot.metadata.hasPendingWrites,
        })),
      )
    },
    onError,
  )
}

// 既存のUUIDを文書IDにして登録する。保存するのは title と status だけ。
export function addAnime(uid: string, animeId: string, title: string) {
  return setDoc(animeDoc(uid, animeId), { title, status: 'unwatched' })
}

export function updateAnimeTitle(uid: string, animeId: string, title: string) {
  return updateDoc(animeDoc(uid, animeId), { title })
}

export function updateAnimeStatus(uid: string, animeId: string, status: AnimeStatus) {
  return updateDoc(animeDoc(uid, animeId), { status })
}

export function deleteAnime(uid: string, animeId: string) {
  return deleteDoc(animeDoc(uid, animeId))
}
