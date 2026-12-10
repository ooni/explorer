import { FormattedMessage } from 'react-intl'

type AccessPointStatusProps = {
  icon?: React.ReactNode
  label: React.ReactNode
  ok?: boolean
  // Defaults to OK / Failed / Unknown depending on `ok`
  content?: React.ReactNode
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'content'>

const defaultContentId = (ok?: boolean) => {
  if (ok === true) return 'General.OK'
  if (ok === false) return 'General.Failed'
  return 'Measurement.Details.Endpoint.Status.Unknown'
}

const AccessPointStatus = ({
  icon,
  label,
  ok,
  content,
  ...props
}: AccessPointStatusProps) => (
  <div {...props}>
    {icon}
    <div className="font-bold text-xs">{label}</div>
    <div className={`${ok ? '' : 'text-yellow-1000'} text-2xl font-extralight`}>
      {content === undefined ? (
        <FormattedMessage id={defaultContentId(ok)} />
      ) : (
        content
      )}
    </div>
  </div>
)

export default AccessPointStatus
