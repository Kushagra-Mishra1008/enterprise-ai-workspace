import { Tabs, Tab, Box } from '@mui/material'

function WorkspaceTabs({ tabs, activeTab, onChangeTab, disabled }) {
  return (
    <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', px: 4 }}>
      <Tabs
        value={activeTab}
        onChange={(e, value) => onChangeTab(value)}
        textColor="primary"
        indicatorColor="primary"
      >
        {tabs.map((tab) => (
          <Tab
            key={tab}
            label={tab}
            value={tab}
            disabled={disabled}
            sx={{ textTransform: 'none', fontWeight: 500 }}
          />
        ))}
      </Tabs>
    </Box>
  )
}

export default WorkspaceTabs