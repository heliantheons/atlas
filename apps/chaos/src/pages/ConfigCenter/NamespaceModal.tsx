import { useState, type FormEvent } from 'react'
import { Button, Dialog, Input, Spinner, Tag, toast } from '@heliannuuthus/ui'
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import { chaosConfigCenterApi, type ConfigNamespace } from '@/services'
import styles from './NamespaceModal.module.scss'

interface NamespaceModalProps {
  open: boolean
  namespaces: ConfigNamespace[]
  onOpenChange: (open: boolean) => void
  onChanged: (selectNamespaceId?: string) => void
}

export function NamespaceModal({ open, namespaces, onOpenChange, onChanged }: NamespaceModalProps) {
  const [newId, setNewId] = useState('')
  const [newName, setNewName] = useState('')
  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [savingId, setSavingId] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<ConfigNamespace | null>(null)
  const [deleting, setDeleting] = useState(false)

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault()
    const trimmedName = newName.trim()
    const trimmedId = newId.trim()
    if (!trimmedName) {
      toast.error('请填写命名空间名称')
      return
    }
    if (trimmedId && !/^[a-zA-Z0-9._-]{1,64}$/.test(trimmedId)) {
      toast.error('命名空间 ID 仅支持字母、数字、点、下划线和短横线')
      return
    }
    setCreating(true)
    try {
      const created = await chaosConfigCenterApi.createNamespace({
        id: trimmedId || undefined,
        name: trimmedName,
      })
      toast.success(`命名空间「${created.name}」已创建`)
      setNewId('')
      setNewName('')
      onChanged(created.id)
    } catch {
      // Request interceptor surfaces API error toast
    } finally {
      setCreating(false)
    }
  }

  const startEdit = (ns: ConfigNamespace) => {
    setEditingId(ns.id)
    setEditingName(ns.name)
  }

  const commitEdit = async (nsId: string) => {
    const trimmed = editingName.trim()
    if (!trimmed) {
      toast.error('命名空间名称不能为空')
      return
    }
    setSavingId(nsId)
    try {
      await chaosConfigCenterApi.updateNamespace(nsId, { name: trimmed })
      toast.success('命名空间名称已更新')
      setEditingId(null)
      onChanged()
    } catch {
      // Request interceptor surfaces API error toast
    } finally {
      setSavingId(null)
    }
  }

  const confirmDelete = async () => {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await chaosConfigCenterApi.deleteNamespace(pendingDelete.id)
      toast.success(`已删除命名空间「${pendingDelete.name}」`)
      setPendingDelete(null)
      onChanged('')
    } catch {
      // Request interceptor surfaces API error toast
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={onOpenChange}
        title="管理命名空间"
        description="按环境或域隔离配置集合；存在配置的命名空间需先清空后才可删除。"
        classes={{ content: styles.dialog }}
        cancel={{ label: '关闭' }}
      >
        <div className={styles.body}>
          <form className={styles.createForm} onSubmit={event => void handleCreate(event)}>
            <div className={styles.formFields}>
              <label>
                <span>显示名称</span>
                <Input
                  value={newName}
                  onChange={event => setNewName(event.target.value)}
                  placeholder="例如：生产环境"
                  maxLength={128}
                />
              </label>
              <label>
                <span>命名空间 ID（可选）</span>
                <Input
                  value={newId}
                  onChange={event => setNewId(event.target.value)}
                  placeholder="留空自动生成 UUID"
                  maxLength={64}
                  spellCheck={false}
                />
              </label>
            </div>
            <Button type="submit" disabled={creating || !newName.trim()}>
              {creating ? <Spinner /> : <Plus aria-hidden="true" />}
              新建命名空间
            </Button>
          </form>

          <div className={styles.list} role="list" aria-label="已有命名空间">
            {namespaces.map(ns => {
              const isEditing = editingId === ns.id
              return (
                <div key={ns.id || 'public'} className={styles.row} role="listitem">
                  <div className={styles.identity}>
                    {isEditing ? (
                      <div className={styles.editRow}>
                        <Input
                          value={editingName}
                          onChange={event => setEditingName(event.target.value)}
                          maxLength={128}
                          aria-label="新命名空间名称"
                        />
                        <Button
                          size="icon-sm"
                          variant="default"
                          aria-label="保存名称"
                          disabled={savingId === ns.id}
                          onClick={() => void commitEdit(ns.id)}
                        >
                          {savingId === ns.id ? <Spinner /> : <Check aria-hidden="true" />}
                        </Button>
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label="取消重命名"
                          onClick={() => setEditingId(null)}
                        >
                          <X aria-hidden="true" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div className={styles.titleLine}>
                          <strong>{ns.name}</strong>
                          {ns.builtin ? <Tag type="info">默认保留</Tag> : null}
                        </div>
                        <code>{ns.id || 'public (默认租户)'}</code>
                      </>
                    )}
                  </div>

                  {!ns.builtin && !isEditing ? (
                    <div className={styles.rowActions}>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`重命名 ${ns.name}`}
                        onClick={() => startEdit(ns)}
                      >
                        <Pencil aria-hidden="true" />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`删除 ${ns.name}`}
                        onClick={() => setPendingDelete(ns)}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>
        </div>
      </Dialog>

      <Dialog
        open={pendingDelete !== null}
        onOpenChange={nextOpen => {
          if (!nextOpen && !deleting) setPendingDelete(null)
        }}
        title="删除命名空间"
        description={`确认删除命名空间「${pendingDelete?.name ?? ''}」（${pendingDelete?.id ?? ''}）？仅空命名空间允许删除。`}
        cancel={{ label: '取消' }}
        confirm={{
          label: deleting ? '删除中…' : '确认删除',
          onClick: () => void confirmDelete(),
        }}
      />
    </>
  )
}
