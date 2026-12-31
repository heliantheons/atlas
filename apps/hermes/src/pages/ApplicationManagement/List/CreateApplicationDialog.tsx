import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { LoaderCircle } from 'lucide-react'
import { Button, Dialog, Input, toast } from '@heliannuuthus/ui'
import { FormField } from '@/components/forms/FormField'
import { applicationApi } from '@/services'
import type { Application } from '@/types'

const appIdPattern = /^[a-zA-Z0-9_-]{4,32}$/

const createApplicationSchema = z.object({
  name: z.string().trim().min(1, '请输入应用名称').max(32, '应用名称不能超过 32 个字符'),
  app_id: z
    .string()
    .trim()
    .refine(
      value => value === '' || appIdPattern.test(value),
      '应用 ID 需为 4–32 个字符，仅允许字母、数字、下划线和连字符'
    ),
  description: z.string().trim().min(1, '请输入应用描述').max(512, '应用描述不能超过 512 个字符'),
})

type CreateApplicationValues = z.infer<typeof createApplicationSchema>

interface CreateApplicationDialogProps {
  open: boolean
  domainId: string
  onOpenChange: (open: boolean) => void
  onCreated: (application: Application) => void
}

const defaultValues: CreateApplicationValues = {
  name: '',
  app_id: '',
  description: '',
}

export function CreateApplicationDialog({
  open,
  domainId,
  onOpenChange,
  onCreated,
}: CreateApplicationDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateApplicationValues>({
    resolver: zodResolver(createApplicationSchema),
    defaultValues,
  })

  useEffect(() => {
    if (open) reset(defaultValues)
  }, [open, reset])

  const submit = handleSubmit(async values => {
    try {
      const created = await applicationApi.create(domainId, {
        app_id: values.app_id || undefined,
        name: values.name,
        description: values.description,
      })
      toast.success('应用已创建')
      onOpenChange(false)
      onCreated(created)
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : '创建应用失败')
    }
  })

  return (
    <Dialog
      open={open}
      onOpenChange={next => !isSubmitting && onOpenChange(next)}
      closable={!isSubmitting}
      title="创建应用"
      description="填写基础信息快速创建应用，回调地址、图标、密钥与身份源可在创建后继续配置。"
    >
      <form onSubmit={submit} noValidate>
        <div className="grid gap-5">
          <FormField
            label="应用名称"
            htmlFor="create-app-name"
            required
            error={errors.name?.message}
          >
            <Input
              id="create-app-name"
              autoComplete="off"
              autoFocus
              maxLength={32}
              placeholder="如：运营管理后台"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.name)}
              {...register('name')}
            />
          </FormField>

          <FormField
            label="应用 ID"
            htmlFor="create-app-id"
            error={errors.app_id?.message}
            description="可选；留空由系统自动生成。4–32 个字符，仅允许字母、数字、_ 和 -，创建后不可修改。"
          >
            <Input
              id="create-app-id"
              autoComplete="off"
              maxLength={32}
              className="font-mono"
              placeholder="留空自动生成，如 atlas-console"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.app_id)}
              {...register('app_id')}
            />
          </FormField>

          <FormField
            label="描述"
            htmlFor="create-app-description"
            required
            error={errors.description?.message}
          >
            <Input.TextArea
              id="create-app-description"
              rows={3}
              maxLength={512}
              placeholder="简要说明该应用的用途与接入场景"
              disabled={isSubmitting}
              aria-invalid={Boolean(errors.description)}
              {...register('description')}
            />
          </FormField>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
          >
            取消
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
            创建应用
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
