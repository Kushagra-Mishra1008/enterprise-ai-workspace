import GeneratedContentPanel from './GeneratedContentPanel.jsx'

function SummaryTab({ selectedDocument }) {
  return (
    <GeneratedContentPanel
      selectedDocument={selectedDocument}
      mode="summarize"
      label="Summary"
      requiresLanguage={false}
    />
  )
}

export default SummaryTab