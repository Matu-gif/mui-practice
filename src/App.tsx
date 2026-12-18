import { useEffect, useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemText from '@mui/material/ListItemText'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import TextField from '@mui/material/TextField'
import { FirebaseError } from 'firebase/app'
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth'
import { auth, googleProvider } from './lib/firebase'

type Anime = {
  id: string
  title: string
  status: 'unwatched' | 'watching' | 'completed'
}

// ログインの状態。「ログイン済みなのにユーザーがいない」組み合わせを作れないよう1つの型にまとめる。
type AuthState =
  | { status: 'checking' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; user: User }

function getErrorCode(error: unknown) {
  if (error instanceof FirebaseError) return error.code
  return 'unknown'
}

function App() {
  const [title, setTitle] = useState('')
  const [animeList, setAnimeList] = useState<Anime[]>([])
  const [animeToDelete, setAnimeToDelete] = useState<Anime | null>(null)
  const [animeToEdit, setAnimeToEdit] = useState<Anime | null>(null)
  const [editedTitle, setEditedTitle] = useState('')
  const [authState, setAuthState] = useState<AuthState>({ status: 'checking' })
  const [authErrorMessage, setAuthErrorMessage] = useState('')

  // ログイン状態の変化（開いたとき・ログイン・ログアウト）を受け取る。画面の切り替えはここだけで行う。
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (signedInUser) => {
      if (signedInUser) {
        setAuthState({ status: 'signedIn', user: signedInUser })
        return
      }
      setAuthState({ status: 'signedOut' })
    })
    return unsubscribe
  }, [])

  async function signInWithGoogle() {
    setAuthErrorMessage('')
    try {
      await signInWithPopup(auth, googleProvider)
    } catch (error) {
      const errorCode = getErrorCode(error)
      // 利用者がポップアップを閉じただけのときは何も表示しない。
      if (errorCode === 'auth/popup-closed-by-user') return
      if (errorCode === 'auth/cancelled-popup-request') return

      console.error('[auth] ログイン失敗', errorCode)
      if (errorCode === 'auth/popup-blocked') {
        setAuthErrorMessage(
          'ポップアップがブロックされました。このサイトのポップアップを許可してから、もう一度押してください。',
        )
        return
      }
      setAuthErrorMessage('ログインできませんでした。時間をおいてもう一度お試しください。')
    }
  }

  async function signOutCurrentUser() {
    setAuthErrorMessage('')
    try {
      await signOut(auth)
      setAnimeList([])
      setTitle('')
      closeEditDialog()
      setAnimeToDelete(null)
    } catch (error) {
      console.error('[auth] ログアウト失敗', getErrorCode(error))
      setAuthErrorMessage('ログアウトできませんでした。もう一度お試しください。')
    }
  }

  function addAnime() {
    const trimmedTitle = title.trim()
    if (!trimmedTitle) return

    setAnimeList((current) => [
      ...current,
      { id: crypto.randomUUID(), title: trimmedTitle, status: 'unwatched' },
    ])
    setTitle('')
  }

  function deleteAnime() {
    if (!animeToDelete) return

    setAnimeList((current) =>
      current.filter((item) => item.id !== animeToDelete.id),
    )
    setAnimeToDelete(null)
  }

  function closeEditDialog() {
    setAnimeToEdit(null)
    setEditedTitle('')
  }

  function saveEditedAnime() {
    const trimmedTitle = editedTitle.trim()
    if (!animeToEdit || !trimmedTitle) return

    setAnimeList((current) =>
      current.map((item) =>
        item.id === animeToEdit.id ? { ...item, title: trimmedTitle } : item,
      ),
    )
    closeEditDialog()
  }

  if (authState.status === 'checking') {
    return (
      <main className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto flex max-w-4xl items-center gap-3">
          <CircularProgress size={24} />
          <p className="text-slate-600">ログイン状態を確認しています</p>
        </div>
      </main>
    )
  }

  if (authState.status === 'signedOut') {
    return (
      <main className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-4xl">
          <h1 className="mb-6 text-3xl font-bold text-slate-900">
            アニメ視聴管理
          </h1>
          <Card elevation={1}>
            <CardContent>
              <p className="mb-4 text-slate-700">
                Googleアカウントでログインすると、作品の一覧を使えます。
              </p>
              {authErrorMessage && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {authErrorMessage}
                </Alert>
              )}
              <Button variant="contained" onClick={signInWithGoogle}>
                Googleでログイン
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-4xl">
        <h1 className="mb-6 text-3xl font-bold text-slate-900">
          アニメ視聴管理
        </h1>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-slate-700">
            {authState.user.displayName ?? 'Googleアカウント'}さんでログイン中
          </p>
          <Button variant="outlined" onClick={signOutCurrentUser}>
            ログアウト
          </Button>
        </div>
        {authErrorMessage && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {authErrorMessage}
          </Alert>
        )}
        <Card elevation={1}>
          <CardContent>
            <form
              className="flex flex-col gap-3 sm:flex-row"
              onSubmit={(event) => {
                event.preventDefault()
                addAnime()
              }}
            >
              <TextField
                fullWidth
                label="アニメタイトル"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
              <Button
                type="submit"
                variant="contained"
                disabled={!title.trim()}
                sx={{ minWidth: 120 }}
              >
                追加
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card elevation={2} className="mt-6">
          <CardContent>
            <h2 className="text-xl font-bold text-slate-900">作品一覧</h2>
            {animeList.length === 0 ? (
              <p className="mt-4 text-slate-600">まだ作品が登録されていません。</p>
            ) : (
              <List>
                {animeList.map((anime) => (
                  <ListItem key={anime.id} sx={{ gap: 2, flexWrap: 'wrap' }}>
                    <ListItemText primary={anime.title} />
                    <FormControl size="small" sx={{ minWidth: 132 }}>
                      <InputLabel id={`status-label-${anime.id}`}>
                        視聴状況
                      </InputLabel>
                      <Select
                        labelId={`status-label-${anime.id}`}
                        value={anime.status}
                        label="視聴状況"
                        onChange={(event) => {
                          setAnimeList((current) =>
                            current.map((item) =>
                              item.id === anime.id
                                ? { ...item, status: event.target.value as Anime['status'] }
                                : item,
                            ),
                          )
                        }}
                      >
                        <MenuItem value="unwatched">未視聴</MenuItem>
                        <MenuItem value="watching">視聴中</MenuItem>
                        <MenuItem value="completed">完了</MenuItem>
                      </Select>
                    </FormControl>
                    <Button
                      onClick={() => {
                        setAnimeToEdit(anime)
                        setEditedTitle(anime.title)
                      }}
                    >
                      編集
                    </Button>
                    <Button color="error" onClick={() => setAnimeToDelete(anime)}>
                      削除
                    </Button>
                  </ListItem>
                ))}
              </List>
            )}
          </CardContent>
        </Card>
      </div>
      <Dialog
        open={animeToEdit !== null}
        onClose={closeEditDialog}
        aria-labelledby="edit-anime-title"
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle id="edit-anime-title">作品タイトルの編集</DialogTitle>
        <DialogContent>
          <form
            id="edit-anime-form"
            onSubmit={(event) => {
              event.preventDefault()
              saveEditedAnime()
            }}
          >
            <TextField
              autoFocus
              fullWidth
              margin="dense"
              label="アニメタイトル"
              value={editedTitle}
              onChange={(event) => setEditedTitle(event.target.value)}
              helperText="空欄・空白だけでは保存できません。"
            />
          </form>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeEditDialog}>キャンセル</Button>
          <Button
            type="submit"
            form="edit-anime-form"
            variant="contained"
            disabled={!editedTitle.trim()}
          >
            保存
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={animeToDelete !== null}
        onClose={() => setAnimeToDelete(null)}
        aria-labelledby="delete-anime-title"
        aria-describedby="delete-anime-description"
      >
        <DialogTitle id="delete-anime-title">作品の削除</DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-anime-description">
            「{animeToDelete?.title}」を削除しますか？
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button autoFocus onClick={() => setAnimeToDelete(null)}>
            キャンセル
          </Button>
          <Button color="error" variant="contained" onClick={deleteAnime}>
            削除する
          </Button>
        </DialogActions>
      </Dialog>
    </main>
  )
}

export default App
