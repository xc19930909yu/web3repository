import { formatUnits, parseUnits } from "viem"
import { useAccount, useBalance } from "wagmi"

const Info = () => {
  const { address } = useAccount()
  const { data, error } = useBalance({ address })
  const { data: rccTokenData } = useBalance({ address, token: '0xC90c2126Cd82c3c86D73390dAdf61397E561D11b' }) // 0x6FCE5Dd421c88B7df4552E037362Bcea35Ae0AcB
  console.log(data, 'balance')

  // parseUnits()

  //Rcc
  return (
    <div>
      <div>Address: {address}</div>
      {
        data && <div>ETH Balance: {data?.formatted} ------- formatted{formatUnits(data?.value, 18)}</div>
      }
      <div>test18 Balance: {rccTokenData?.formatted}</div> 
    </div>
  )
}

export default Info