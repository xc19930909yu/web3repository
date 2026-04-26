import Faucet from '@/components/Faucet'
import Header from '@/components/Header'
import Footer from '@/components/Footer'

export default function FaucetPage() {
  return (
    <div className="min-h-screen flex flex-col mt-[-5rem]  pt-40 pb-12 bg-gradient-to-b from-[rgba(182,249,6,0.1)] to-transparent transition-colors duration-300">      
      <main className="flex-grow pt-24 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-10">
            <h1 className="text-3xl font-bold text-white mb-4">
              Web3 工具箱
            </h1>
            <p className="text-white">
              开发者测试工具集合
            </p>
          </div>
          
          <Faucet />
        </div>
      </main>

    </div>
  )
}

