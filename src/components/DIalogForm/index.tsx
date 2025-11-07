import { Form, Input, Modal, message } from 'antd'
import type { Rule } from 'antd/es/form'
import { useEffect } from 'react'

export interface FormItemConfig {
  name: string
  label: string
  placeholder?: string
  componentType?: 'input' | 'password' | 'email' | 'textarea'
  rules?: Rule[]
  componentProps?: Record<string, unknown>
}

export interface DialogFormProps<T extends Record<string, unknown> = Record<string, unknown>> {
  formItems: FormItemConfig[]
  open?: boolean
  title?: string
  loading?: boolean
  initialValues?: T
  onCancel?: () => void
  onOk?: (values: T) => void
  onValuesChange?: (changedValues: Partial<T>, allValues: T) => void
}

// 组件映射
const formComponents = {
  input: Input,
  password: Input.Password,
  email: Input,
  textarea: Input.TextArea,
}

export default function DialogForm<T extends Record<string, unknown> = Record<string, unknown>>({
  formItems,
  open,
  title = '表单对话框',
  loading = false,
  initialValues,
  onCancel,
  onOk,
  onValuesChange,
}: DialogFormProps<T>) {
  const [form] = Form.useForm()

  const handleAfterClose = () => {
    form.resetFields()
  }

  const handleOk = async () => {
    try {
      const values = await form.validateFields()
      await onOk?.(values)
    } catch (error: unknown) {
      const formError = error as { errorFields?: Array<{ errors?: string[] }> }
      if (formError?.errorFields?.[0]?.errors?.[0]) {
        message.error(formError.errorFields[0].errors[0])
      }
    }
  }

  const handleCancel = () => {
    onCancel?.()
  }

  // 🟢 符合文章观点：useEffect 用于同步外部世界（Ant Design Form）
  // 这是合理的，因为我们在同步第三方库的状态，不是 React 内部状态
  // 但优化：只在 open 为 true 时执行，避免不必要的同步
  useEffect(() => {
    if (!open) return // 弹窗关闭时不需要同步
    
    if (initialValues) {
      form.setFieldsValue(initialValues)
    } else {
      form.resetFields()
    }
  }, [open, initialValues, form])

  return (
    <Modal
      title={title}
      open={open}
      onOk={handleOk}
      onCancel={handleCancel}
      afterClose={handleAfterClose}
      confirmLoading={loading}
    >
      <Form 
        form={form} 
        layout="vertical" 
        onValuesChange={onValuesChange}
      >
        {formItems.map(item => {
          const componentType = item.componentType || 'input'
          const Component = formComponents[componentType as keyof typeof formComponents]

          const componentProps = {
            placeholder: item.placeholder,
            ...(componentType === 'email' && { type: 'email' }),
            ...item.componentProps,
          }

          return (
            <Form.Item key={item.name} name={item.name} label={item.label} rules={item.rules}>
              <Component {...componentProps} />
            </Form.Item>
          )
        })}
      </Form>
    </Modal>
  )
}
