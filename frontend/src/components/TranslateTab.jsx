import GeneratedContentPanel from './GeneratedContentPanel.jsx'

function TranslateTab({ selectedDocument }) {
  return (
    <GeneratedContentPanel
      selectedDocument={selectedDocument}
      mode="translate"
      label="Translation"
      requiresLanguage={true}
    />
  )
}

export default TranslateTab