export default function Footer() {
  return (
    <footer className="bg-black/30 backdrop-blur-sm border-t border-white/10">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center text-gray-300">
          <p>&copy; {new Date().getFullYear()} MetaNode社区. All rights reserved.</p>
          <p className="mt-2 text-sm">
            Powered by MetaNode
          </p>
        </div>
      </div>
    </footer>
  )
}

