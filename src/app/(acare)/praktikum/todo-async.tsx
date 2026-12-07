/**
 * Modul 9 — Todo List Async (JSONPlaceholder).
 *
 * Bukti praktikum:
 *  - GET `/todos?_limit=10` lewat `useEffect` + `AbortController`.
 *  - `ActivityIndicator` saat GET berlangsung.
 *  - Form POST untuk menambah Todo.
 *  - Toggle PATCH untuk Todo dari server.
 *  - `try/catch` + pesan error + tombol retry.
 *
 * Halaman ini terisolasi dari alur ACare. Todo lokal hasil POST tidak dikirim
 * ke endpoint PATCH karena JSONPlaceholder hanya API simulasi.
 */

import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PraktikumHeader } from '@/components/praktikum/praktikum-header';
import { ACareColors } from '@/constants/theme';
import {
  JSONPLACEHOLDER_BASE_URL,
  createTodo,
  fetchTodos,
  getTodoErrorMessage,
  patchTodoCompleted,
  type TodoItem,
} from '@/services/jsonplaceholder-todo-service';
import { praktikumStyles as ext } from '@/styles/praktikum';

const MAX_TITLE_LENGTH = 120;
const ERROR_COLOR = '#B91C1C';

/** Bedakan pembatalan request dari kegagalan jaringan biasa. */
function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

export default function PraktikumTodoAsyncScreen() {
  const insets = useSafeAreaInsets();
  const mountedRef = useRef(true);
  const localTodoIdRef = useRef(-1);

  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [patchError, setPatchError] = useState<string | null>(null);

  const reloadTodos = useCallback(async () => {
    try {
      const result = await fetchTodos();
      if (!mountedRef.current) return;
      setTodos(result);
      setListError(null);
    } catch (error) {
      if (!mountedRef.current || isAbortError(error)) return;
      setListError(getTodoErrorMessage(error));
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const controller = new AbortController();

    fetchTodos(controller.signal)
      .then((result) => {
        if (!mountedRef.current || controller.signal.aborted) return;
        setTodos(result);
        setListError(null);
      })
      .catch((error: unknown) => {
        if (!mountedRef.current || controller.signal.aborted) return;
        if (isAbortError(error)) return;
        setListError(getTodoErrorMessage(error));
      })
      .finally(() => {
        if (mountedRef.current && !controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => {
      mountedRef.current = false;
      controller.abort();
    };
  }, []);

  async function handleAddTodo() {
    if (isSubmitting) return;

    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      setSubmitError('Judul todo tidak boleh kosong.');
      return;
    }

    if (trimmedTitle.length > MAX_TITLE_LENGTH) {
      setSubmitError(`Judul todo maksimal ${MAX_TITLE_LENGTH} karakter.`);
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const created = await createTodo(trimmedTitle);
      if (!mountedRef.current) return;

      // JSONPlaceholder dapat mengembalikan ID simulasi yang sama untuk POST
      // berikutnya. ID lokal negatif menjaga daftar tetap unik dan memastikan
      // item ini tidak pernah dikirim ke endpoint PATCH server.
      const localTodo: TodoItem = {
        id: localTodoIdRef.current,
        title: created.title,
        completed: created.completed,
        source: 'local',
      };
      localTodoIdRef.current -= 1;

      setTodos((current) => [localTodo, ...current]);
      setTitle('');
    } catch (error) {
      if (!mountedRef.current) return;

      const message = getTodoErrorMessage(error);
      setSubmitError(message);
      if (Platform.OS !== 'web') {
        Alert.alert('Gagal menambah Todo', message);
      }
    } finally {
      if (mountedRef.current) {
        setIsSubmitting(false);
      }
    }
  }

  async function handleToggleTodo(id: number) {
    if (updatingId !== null) return;

    const target = todos.find((item) => item.id === id);
    if (!target) return;

    setPatchError(null);

    if (target.source === 'local') {
      setTodos((current) =>
        current.map((item) =>
          item.id === id ? { ...item, completed: !item.completed } : item
        )
      );
      return;
    }

    setUpdatingId(id);

    try {
      const updated = await patchTodoCompleted(id, !target.completed);
      if (!mountedRef.current) return;

      setTodos((current) =>
        current.map((item) => (item.id === id ? updated : item))
      );
    } catch (error) {
      if (!mountedRef.current) return;

      const message = getTodoErrorMessage(error);
      setPatchError(message);
      if (Platform.OS !== 'web') {
        Alert.alert('Gagal mengubah status Todo', message);
      }
    } finally {
      if (mountedRef.current) {
        setUpdatingId(null);
      }
    }
  }

  function handleRetry() {
    setPatchError(null);
    setIsLoading(true);
    setListError(null);
    void reloadTodos();
  }

  const header = (
    <View style={localStyles.headerBlock}>
      <PraktikumHeader
        title="Modul 9 — Todo List Async"
        subtitle="GET, POST, PATCH, loading, dan error handling"
      />

      <View style={ext.card}>
        <View style={ext.iconRow}>
          <Ionicons
            name="cloud-outline"
            size={20}
            color={ACareColors.primary}
          />
          <Text style={ext.cardTitle}>JSONPlaceholder — API Simulasi</Text>
        </View>
        <Text style={ext.sectionNote}>
          Data diambil dari {JSONPLACEHOLDER_BASE_URL}/todos?_limit=10.
          JSONPlaceholder hanya API latihan: POST/PATCH memberi respons contoh
          dan tidak menyimpan perubahan secara permanen. Setelah reload, data
          kembali ke kondisi awal.
        </Text>
      </View>

      <View style={ext.card}>
        <Text style={ext.cardTitle}>Tambah Todo</Text>
        <TextInput
          style={ext.input}
          value={title}
          onChangeText={(value) => {
            setTitle(value);
            if (submitError) setSubmitError(null);
          }}
          placeholder="Contoh: Review materi async/await"
          placeholderTextColor={ACareColors.slate400}
          maxLength={MAX_TITLE_LENGTH}
          editable={!isSubmitting}
          returnKeyType="done"
          onSubmitEditing={() => void handleAddTodo()}
          accessibilityLabel="Judul Todo baru"
        />
        <TouchableOpacity
          style={[ext.primaryButton, isSubmitting && localStyles.disabledButton]}
          onPress={() => void handleAddTodo()}
          disabled={isSubmitting}
          accessibilityRole="button"
          accessibilityLabel="Tambah Todo dengan POST">
          {isSubmitting ? (
            <ActivityIndicator size="small" color={ACareColors.white} />
          ) : (
            <Text style={ext.primaryButtonText}>Tambah Todo (POST)</Text>
          )}
        </TouchableOpacity>
        {submitError ? (
          <Text style={localStyles.inlineError}>{submitError}</Text>
        ) : null}
        <Text style={ext.sectionNote}>
          Judul maksimal {MAX_TITLE_LENGTH} karakter. Todo baru hanya berlaku di
          sesi ini dan tidak dikirim ke PATCH server.
        </Text>
      </View>

      {listError ? (
        <View style={localStyles.errorCard}>
          <View style={ext.iconRow}>
            <Ionicons
              name="alert-circle"
              size={20}
              color={ERROR_COLOR}
            />
            <Text style={localStyles.errorTitle}>Gagal memuat Todo</Text>
          </View>
          <Text style={localStyles.errorText}>{listError}</Text>
          <TouchableOpacity
            style={ext.secondaryButton}
            onPress={handleRetry}
            accessibilityRole="button"
            accessibilityLabel="Coba lagi memuat Todo">
            <Text style={ext.secondaryButtonText}>Coba Lagi</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {patchError ? (
        <View style={localStyles.errorCard}>
          <View style={ext.iconRow}>
            <Ionicons
              name="alert-circle"
              size={20}
              color={ERROR_COLOR}
            />
            <Text style={localStyles.errorTitle}>
              Gagal mengubah status Todo
            </Text>
          </View>
          <Text style={localStyles.errorText}>{patchError}</Text>
        </View>
      ) : null}

      <View style={localStyles.listLabelRow}>
        <Text style={ext.label}>Daftar Todo</Text>
        <Text style={ext.sectionNote}>{todos.length} item</Text>
      </View>

      {isLoading && todos.length > 0 ? (
        <View style={localStyles.refreshRow}>
          <ActivityIndicator size="small" color={ACareColors.primary} />
          <Text style={ext.sectionNote}>Memuat ulang Todo…</Text>
        </View>
      ) : null}
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={ext.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <FlatList
        style={ext.screen}
        data={todos}
        keyExtractor={(item) => `${item.source}-${item.id}`}
        contentContainerStyle={[
          ext.content,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={header}
        ListEmptyComponent={
          isLoading ? (
            <View style={localStyles.emptyCard}>
              <ActivityIndicator size="large" color={ACareColors.primary} />
              <Text style={ext.bodyText}>Memuat Todo dari JSONPlaceholder…</Text>
              <Text style={ext.sectionNote}>
                Pastikan perangkat terhubung ke internet.
              </Text>
            </View>
          ) : listError ? undefined : (
            <View style={localStyles.emptyCard}>
              <Ionicons
                name="list-outline"
                size={30}
                color={ACareColors.slate400}
              />
              <Text style={ext.bodyText}>Belum ada Todo.</Text>
              <Text style={ext.sectionNote}>
                Tambahkan Todo baru lewat form di atas.
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          todos.length > 0 ? (
            <Text style={ext.footerNote}>
              Todo server memakai PATCH simulasi. Todo lokal tidak dikirim ke
              server dan akan hilang setelah reload.
            </Text>
          ) : undefined
        }
        renderItem={({ item }) => {
          const isUpdating = updatingId === item.id;

          return (
            <View style={localStyles.todoCard}>
              <TouchableOpacity
                style={localStyles.toggleButton}
                onPress={() => void handleToggleTodo(item.id)}
                disabled={updatingId !== null}
                activeOpacity={0.75}
                accessibilityRole="checkbox"
                accessibilityState={{
                  checked: item.completed,
                  disabled: updatingId !== null,
                }}
                accessibilityLabel={
                  item.completed
                    ? `Tandai belum selesai: ${item.title}`
                    : `Tandai selesai: ${item.title}`
                }>
                {isUpdating ? (
                  <ActivityIndicator size="small" color={ACareColors.primary} />
                ) : (
                  <Ionicons
                    name={item.completed ? 'checkmark-circle' : 'ellipse-outline'}
                    size={26}
                    color={
                      item.completed ? ACareColors.primary : ACareColors.slate400
                    }
                  />
                )}
              </TouchableOpacity>

              <View style={localStyles.todoTextBlock}>
                <Text
                  style={[
                    localStyles.todoTitle,
                    item.completed && localStyles.todoTitleDone,
                  ]}>
                  {item.title}
                </Text>
                <View style={ext.row}>
                  <View
                    style={[
                      ext.pill,
                      item.source === 'local' && localStyles.localPill,
                    ]}>
                    <Text
                      style={[
                        ext.pillText,
                        item.source === 'local' && localStyles.localPillText,
                      ]}>
                      {item.source === 'server' ? 'Server' : 'Lokal — sesi ini'}
                    </Text>
                  </View>
                  <Text style={ext.sectionNote}>
                    {item.completed ? 'Selesai' : 'Belum selesai'}
                  </Text>
                </View>
              </View>
            </View>
          );
        }}
      />
    </KeyboardAvoidingView>
  );
}

const localStyles = StyleSheet.create({
  headerBlock: {
    gap: 12,
  },
  disabledButton: {
    opacity: 0.65,
  },
  listLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  refreshRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  todoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: ACareColors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    padding: 14,
  },
  toggleButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ACareColors.slate50,
  },
  todoTextBlock: {
    flex: 1,
    gap: 6,
  },
  todoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: ACareColors.slate900,
    lineHeight: 20,
  },
  todoTitleDone: {
    color: ACareColors.slate400,
    textDecorationLine: 'line-through',
  },
  localPill: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  localPillText: {
    color: '#B45309',
  },
  emptyCard: {
    alignItems: 'center',
    gap: 8,
    backgroundColor: ACareColors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: ACareColors.slate200,
    padding: 24,
  },
  errorCard: {
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 14,
    gap: 8,
  },
  errorTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#B91C1C',
  },
  errorText: {
    fontSize: 12,
    color: '#7F1D1D',
    lineHeight: 18,
  },
  inlineError: {
    fontSize: 12,
    color: '#B91C1C',
    lineHeight: 18,
  },
});
