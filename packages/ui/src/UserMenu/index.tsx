import { BookOpen, ChevronDown, Copy, LogOut, Settings, UserRound } from 'lucide-react'
import { Avatar, DropdownMenu, type DropdownMenuEntry, Tooltip, cn, toast } from '@heliannuuthus/ui'
import { getProfileUrl, useAtlasAuth } from '@atlas/shared'
import styles from './index.module.scss'

const getUserInitials = (name?: string) => {
  if (!name) return 'U'
  const chars = name.trim()
  if (/^[\u4e00-\u9fa5]/.test(chars)) return chars.substring(0, 1)
  const parts = chars.split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  return chars.substring(0, 2).toUpperCase()
}

const truncateOpenId = (openId: string, head = 8, tail = 4) => {
  if (openId.length <= head + tail + 3) return openId
  return `${openId.slice(0, head)}…${openId.slice(-tail)}`
}

interface UserMenuProps {
  brandColor?: string
  docUrl?: string
  profileUrl?: string | null
  compact?: boolean
  onProfile?: () => void
  onSettings?: () => void
}

export function UserMenu({
  brandColor = 'var(--atlas-primary)',
  docUrl,
  profileUrl = getProfileUrl(),
  compact = false,
  onProfile,
  onSettings,
}: UserMenuProps) {
  const { logout, user } = useAtlasAuth()
  const userName = user?.nickname
  const userAvatar = user?.picture ?? undefined
  const initials = getUserInitials(userName)
  const hasProfileEntry = Boolean(onProfile || profileUrl)

  const copyOpenId = async () => {
    if (!user?.sub) return
    try {
      await navigator.clipboard.writeText(user.sub)
      toast.success('OpenID 已复制')
    } catch {
      toast.error('复制失败，请手动复制')
    }
  }

  const menuItems: DropdownMenuEntry[] = [
    {
      type: 'label',
      label: (
        <div className={styles.userSummary}>
          <Avatar
            src={userAvatar}
            alt={userName || '用户'}
            size="lg"
            fallback={{
              children: initials,
              className: styles.avatarFallback,
              style: { backgroundColor: brandColor },
            }}
          />
          <div className={styles.userSummaryText}>
            <strong>{userName || '用户'}</strong>
            {user?.sub ? (
              <span className={styles.userId} translate="no">
                {truncateOpenId(user.sub, 12, 6)}
              </span>
            ) : (
              <span className={styles.userId}>尚未登录</span>
            )}
          </div>
          {user?.sub ? (
            <Tooltip content="复制 OpenID">
              <button
                type="button"
                className={styles.copyButton}
                onClick={event => {
                  event.stopPropagation()
                  void copyOpenId()
                }}
                aria-label="复制 OpenID"
              >
                <Copy aria-hidden="true" />
              </button>
            </Tooltip>
          ) : null}
        </div>
      ),
    },
    { type: 'separator' },
    ...(hasProfileEntry
      ? [
          onProfile
            ? {
                type: 'item' as const,
                label: '个人中心',
                icon: <UserRound aria-hidden="true" />,
                onSelect: onProfile,
              }
            : {
                type: 'item' as const,
                label: '个人中心',
                icon: <UserRound aria-hidden="true" />,
                href: profileUrl!,
              },
        ]
      : []),
    ...(onSettings
      ? [
          {
            type: 'item' as const,
            label: '设置',
            icon: <Settings aria-hidden="true" />,
            onSelect: onSettings,
          },
        ]
      : []),
    ...(hasProfileEntry || onSettings ? [{ type: 'separator' as const }] : []),
    {
      type: 'item',
      label: '退出登录',
      icon: <LogOut aria-hidden="true" />,
      destructive: true,
      onSelect: () => {
        void logout()
      },
    },
  ]

  return (
    <div className={styles.actions}>
      {docUrl ? (
        <Tooltip content="文档">
          <a
            href={docUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.iconBtn}
            aria-label="打开文档"
          >
            <BookOpen aria-hidden="true" />
          </a>
        </Tooltip>
      ) : null}

      <DropdownMenu
        align="end"
        classes={{
          content: styles.menuPopup,
        }}
        trigger={
          <button
            type="button"
            className={cn(styles.userTrigger, compact && styles.compact)}
            aria-label="打开用户菜单"
          >
            <Avatar
              src={userAvatar}
              alt={userName || '用户'}
              size="default"
              fallback={{
                children: initials,
                className: styles.avatarFallback,
                style: { backgroundColor: brandColor },
              }}
            />
            {!compact ? (
              <>
                <span className={styles.userTriggerText}>
                  <span className={styles.userTriggerName}>{userName || '用户'}</span>
                  {user?.sub ? (
                    <span className={styles.userTriggerOpenid} translate="no" title={user.sub}>
                      {truncateOpenId(user.sub)}
                    </span>
                  ) : null}
                </span>
                <ChevronDown className={styles.chevron} aria-hidden="true" />
              </>
            ) : null}
          </button>
        }
        items={menuItems}
      />
    </div>
  )
}
