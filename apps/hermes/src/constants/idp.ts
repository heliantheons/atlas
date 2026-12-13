export type IdpCategory = 'account' | 'oauth' | 'miniprogram' | 'webauthn'

export interface IdpCatalogItem {
  type: string
  label: string
  category: IdpCategory
  description: string
  iconSlug?: 'github' | 'google' | 'wechat' | 'alipay'
  requiresCredential: boolean
  defaultStrategy?: string
  suggestedTAppId?: string
}

export const IDP_CATALOG: readonly IdpCatalogItem[] = [
  {
    type: 'staff',
    label: '员工账号',
    category: 'account',
    description: '平台运维与内部成员账号认证',
    requiresCredential: false,
    defaultStrategy: 'password',
    suggestedTAppId: 'staff',
  },
  {
    type: 'user',
    label: '用户账号',
    category: 'account',
    description: 'C 端用户账号密码与验证码认证',
    requiresCredential: false,
    defaultStrategy: 'password',
    suggestedTAppId: 'user',
  },
  {
    type: 'oper',
    label: '运营账号',
    category: 'account',
    description: '运营角色专用账号认证',
    requiresCredential: false,
    defaultStrategy: 'password',
    suggestedTAppId: 'oper',
  },
  {
    type: 'github',
    label: 'GitHub',
    category: 'oauth',
    description: 'GitHub OAuth 第三方登录',
    iconSlug: 'github',
    requiresCredential: true,
  },
  {
    type: 'google',
    label: 'Google',
    category: 'oauth',
    description: 'Google OAuth / OIDC 第三方登录',
    iconSlug: 'google',
    requiresCredential: true,
  },
  {
    type: 'wecom',
    label: '企业微信',
    category: 'oauth',
    description: '企业微信组织身份登录',
    requiresCredential: true,
  },
  {
    type: 'wechat',
    label: '微信网页',
    category: 'oauth',
    description: '微信开放平台网站扫码登录',
    iconSlug: 'wechat',
    requiresCredential: true,
  },
  {
    type: 'alipay',
    label: '支付宝网页',
    category: 'oauth',
    description: '支付宝网页授权登录',
    iconSlug: 'alipay',
    requiresCredential: true,
  },
  {
    type: 'tt',
    label: '抖音网页',
    category: 'oauth',
    description: '抖音开放平台网页授权登录',
    requiresCredential: true,
  },
  {
    type: 'wxmp',
    label: '微信小程序',
    category: 'miniprogram',
    description: '微信小程序 code 静默/授权登录',
    iconSlug: 'wechat',
    requiresCredential: true,
  },
  {
    type: 'ttmp',
    label: '抖音小程序',
    category: 'miniprogram',
    description: '抖音小程序 code 登录',
    requiresCredential: true,
  },
  {
    type: 'almp',
    label: '支付宝小程序',
    category: 'miniprogram',
    description: '支付宝小程序授权登录',
    iconSlug: 'alipay',
    requiresCredential: true,
  },
  {
    type: 'passkey',
    label: 'Passkey',
    category: 'webauthn',
    description: 'WebAuthn / 通行密钥无密码登录',
    requiresCredential: false,
    defaultStrategy: 'webauthn',
    suggestedTAppId: 'passkey',
  },
]

export const IDP_CATEGORY_LABELS: Record<IdpCategory, string> = {
  account: '账号认证',
  oauth: '第三方登录',
  miniprogram: '小程序登录',
  webauthn: '无密码认证',
}

export const IDP_TYPE_LABELS: Record<string, string> = {
  ...Object.fromEntries(IDP_CATALOG.map(item => [item.type, item.label])),
  global: '全局身份',
  'wechat-mp': '微信小程序',
  'wechat-web': '微信网页',
  'tt-mp': '抖音小程序',
  'tt-web': '抖音网页',
  'alipay-mp': '支付宝小程序',
  'alipay-web': '支付宝网页',
}

const catalogMap = new Map(IDP_CATALOG.map(item => [item.type, item]))

export function getIdpCatalogItem(idpType: string): IdpCatalogItem | undefined {
  return catalogMap.get(idpType)
}

export function getIdpTypeLabel(idpType: string): string {
  return IDP_TYPE_LABELS[idpType] ?? idpType
}

export function getIdpIconUrl(idpType: string): string | undefined {
  const slug = catalogMap.get(idpType)?.iconSlug
  return slug ? `https://asset.heliannuuthus.com/icons/${slug}.svg` : undefined
}
