import React, { useEffect, useState } from 'react'
import { BookOpen, HeartHandshake, Moon, Sparkles } from 'lucide-react'
import { useApp } from '../store'
import { useRouter } from '../router'
import { PageHead, Segmented } from '../components/ui'
import Prayer from './deen/Prayer'
import Adhkar from './deen/Adhkar'
import Tasbeeh from './deen/Tasbeeh'
import Dua from './deen/Dua'
import Quran from './deen/Quran'

type Tab = 'prayer' | 'adhkar' | 'tasbeeh' | 'dua' | 'quran'

export default function Deen() {
  const { t } = useApp()
  const { route, navigate } = useRouter()
  const [tab, setTab] = useState<Tab>((route.params.get('tab') as Tab) || 'prayer')

  useEffect(() => {
    const q = route.params.get('tab') as Tab | null
    if (q) setTab(q)
  }, [route.params])

  return (
    <div>
      <PageHead title={t('deen.title')} sub={t('deen.sub')} />
      <div className="mb-4 overflow-x-auto">
        <Segmented value={tab} onChange={(v) => { setTab(v); navigate(`/deen?tab=${v}`, { replace: true }) }} options={[
          { value: 'prayer', label: t('deen.prayer'), icon: <Moon size={13} /> },
          { value: 'adhkar', label: t('deen.adhkar'), icon: <Sparkles size={13} /> },
          { value: 'tasbeeh', label: t('deen.tasbeeh'), icon: <HeartHandshake size={13} /> },
          { value: 'dua', label: t('deen.dua'), icon: <HeartHandshake size={13} /> },
          { value: 'quran', label: t('deen.quran'), icon: <BookOpen size={13} /> },
        ]} />
      </div>
      {tab === 'prayer' && <Prayer />}
      {tab === 'adhkar' && <Adhkar />}
      {tab === 'tasbeeh' && <Tasbeeh />}
      {tab === 'dua' && <Dua />}
      {tab === 'quran' && <Quran />}
    </div>
  )
}
