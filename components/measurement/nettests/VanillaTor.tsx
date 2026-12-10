import { MdCheckCircle } from 'react-icons/md'
import { FormattedMessage } from 'react-intl'
import AccessPointStatus from '../AccessPointStatus'
import type { LegacyDetailsProps } from './types'

const VanillaTorDetails = ({ isAnomaly }: LegacyDetailsProps) => (
  <div className="container">
    <div className="flex">
      <AccessPointStatus
        icon={<MdCheckCircle />}
        label={
          <FormattedMessage id="Measurement.Details.VanillaTor.Endpoint.Label.Reachability" />
        }
        ok={!isAnomaly}
      />
    </div>
  </div>
)

export default VanillaTorDetails
