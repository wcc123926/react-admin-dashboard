import { useEffect, useMemo, useState } from 'react'
import { Line, Pie } from '@ant-design/charts'
import {
  ArrowUpOutlined,
  FireOutlined,
  TeamOutlined,
  PhoneOutlined,
  MailOutlined,
  FileTextOutlined,
  DollarOutlined,
  ClockCircleOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { Card, Col, List, Row, Skeleton, Space, Statistic, Tag, Typography, theme, Avatar } from 'antd'
import useConfigStore from '../../store/config'
import type { DashboardStats } from '../../utils/mockData'
import { getDashboardStats } from '../../utils/mockData'
import type { CustomerActivity } from '../customers/types'
import { CustomerStatus } from '../customers/types'

const statusLabelMap: Record<CustomerStatus, string> = {
  [CustomerStatus.Prospect]: 'Prospect',
  [CustomerStatus.InProgress]: 'In Progress',
  [CustomerStatus.Active]: 'Active',
  [CustomerStatus.Churned]: 'Churned',
}

const statusColorMap: Record<CustomerStatus, string> = {
  [CustomerStatus.Prospect]: 'default',
  [CustomerStatus.InProgress]: 'processing',
  [CustomerStatus.Active]: 'success',
  [CustomerStatus.Churned]: 'error',
}

const activityTypeIconMap: Record<CustomerActivity['type'], React.ReactNode> = {
  call: <PhoneOutlined />,
  email: <MailOutlined />,
  note: <FileTextOutlined />,
  deal: <DollarOutlined />,
}

const activityTypeColorMap: Record<CustomerActivity['type'], string> = {
  call: '#1890ff',
  email: '#52c41a',
  note: '#faad14',
  deal: '#722ed1',
}

const activityTypeLabelMap: Record<CustomerActivity['type'], string> = {
  call: 'Call',
  email: 'Email',
  note: 'Note',
  deal: 'Deal',
}

const formatRelativeTime = (timestamp: string): string => {
  const now = new Date()
  const time = new Date(timestamp)
  const diffMs = now.getTime() - time.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays}d ago`
  return time.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

const getCustomerName = (customerId: string): string => {
  const customerMap: Record<string, string> = {
    'CUS-1001': 'Acme Corp',
    'CUS-1002': 'Nova Retail',
    'CUS-1003': 'BrightPath Health',
    'CUS-1004': 'Atlas Logistics',
  }
  return customerMap[customerId] || 'Unknown'
}

const DashboardPage = () => {
  const [stats, setStats] = useState<DashboardStats>()
  const [loading, setLoading] = useState(true)
  const { token } = theme.useToken()
  const algorithms = useConfigStore(state => state.themeConfig._algorithm)
  const isDarkMode = algorithms.includes('dark')

  useEffect(() => {
    let mounted = true
    const load = async () => {
      setLoading(true)
      try {
        const nextStats = await getDashboardStats()
        if (mounted) {
          setStats(nextStats)
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    const timer = setInterval(load, 1000 * 60 * 5)
    return () => {
      mounted = false
      clearInterval(timer)
    }
  }, [])

  const metricCards = useMemo(() => ([
    {
      title: 'Total Customers',
      value: stats?.totalCustomers ?? 0,
      suffix: 'customers',
      icon: <TeamOutlined style={{ color: '#1890ff' }} />,
      trend: '+12% MoM',
    },
    {
      title: 'New Customers (Monthly)',
      value: stats?.newCustomers ?? 0,
      suffix: 'customers',
      icon: <ArrowUpOutlined style={{ color: '#52c41a' }} />,
      trend: '+8% YoY',
    },
    {
      title: 'MRR',
      value: stats?.monthlyRecurringRevenue ?? 0,
      prefix: '¥',
      icon: <FireOutlined style={{ color: '#fa8c16' }} />,
      trend: '+5.6% QoQ',
    },
    {
      title: 'Active Deals',
      value: stats?.activeDeals ?? 0,
      suffix: 'deals',
      icon: <ArrowUpOutlined style={{ color: '#722ed1' }} />,
      trend: '72% win rate',
    },
  ]), [stats])

  const metricCardStyle: React.CSSProperties = {
    background: token.colorBgElevated,
    border: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: token.borderRadiusLG,
    minHeight: 120,
  }

  const chartThemeConfig = isDarkMode ? { theme: 'classicDark' } : { theme: 'classic' }

  if (loading && !stats) {
    return <Skeleton active paragraph={{ rows: 12 }} />
  }

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Row gutter={[16, 16]}>
        {metricCards.map(card => (
          <Col key={card.title} xs={24} sm={12} lg={6}>
            <Card styles={{ body: { padding: 16 } }} style={metricCardStyle}>
              <Space align="start">
                {card.icon}
                <Statistic
                  title={card.title}
                  value={card.value}
                  prefix={card.prefix}
                  suffix={card.suffix}
                  valueStyle={{ color: token.colorText }}
                />
              </Space>
              <Typography.Text style={{ color: token.colorTextSecondary }}>{card.trend}</Typography.Text>
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card title="Revenue Trend" extra={<Typography.Text type="secondary">Last 6 months</Typography.Text>}>
            {stats ? (
              <Line
                data={stats.revenueTrend}
                xField="month"
                yField="revenue"
                smooth
                height={320}
                point={{ sizeField: 5 }}
                xAxis={{
                  label: { style: { fill: token.colorTextSecondary } },
                  line: { style: { stroke: token.colorBorderSecondary } },
                  tickLine: { style: { stroke: token.colorBorderSecondary } },
                }}
                yAxis={{
                  label: { style: { fill: token.colorTextSecondary } },
                  grid: { line: { style: { stroke: token.colorSplit, lineDash: [4, 4] } } },
                }}
                tooltip={{
                  formatter: (datum: { revenue: number }) => ({
                    name: 'Revenue',
                    value: `¥${datum.revenue.toLocaleString()}`,
                  }),
                }}
                {...chartThemeConfig}
              />
            ) : (
              <Skeleton active />
            )}
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="Customer Sources">
            {stats ? (
              <Pie
                data={stats.sourceDistribution}
                angleField="value"
                colorField="type"
                innerRadius={0.5}
                height={320}
                legend={{
                  position: 'bottom',
                  itemName: { style: { fill: token.colorTextSecondary } },
                }}
                label={{
                  text: 'value',
                  style: { fontWeight: 600, fill: token.colorText },
                }}
                {...chartThemeConfig}
              />
            ) : (
              <Skeleton active />
            )}
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            title="Recent Activity / 最近动态"
            extra={
              <Typography.Link type="secondary" style={{ fontSize: 12 }}>
                View All
              </Typography.Link>
            }
            styles={{ body: { padding: '8px 24px 24px 24px' } }}
          >
            <List
              dataSource={stats?.recentActivities ?? []}
              renderItem={activity => {
                const customerName = getCustomerName(activity.customerId)
                const relativeTime = formatRelativeTime(activity.timestamp)

                return (
                  <List.Item
                    style={{
                      padding: '16px 0',
                      borderBottom: `1px solid ${token.colorBorderSecondary}`,
                    }}
                  >
                    <List.Item.Meta
                      avatar={
                        <Avatar
                          size={40}
                          style={{
                            backgroundColor: activityTypeColorMap[activity.type],
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                          icon={activityTypeIconMap[activity.type]}
                        />
                      }
                      title={
                        <Space wrap size={[8, 4]} style={{ width: '100%' }}>
                          <Typography.Text strong style={{ fontSize: 14 }}>
                            {activity.summary}
                          </Typography.Text>
                          <Space size={4}>
                            {activity.statusAfter && (
                              <Tag
                                color={statusColorMap[activity.statusAfter]}
                                style={{ margin: 0, fontSize: 11 }}
                              >
                                {statusLabelMap[activity.statusAfter]}
                              </Tag>
                            )}
                            <Tag color="default" style={{ margin: 0, fontSize: 11 }}>
                              {activityTypeLabelMap[activity.type]}
                            </Tag>
                          </Space>
                        </Space>
                      }
                      description={
                        <Space wrap size={[8, 4]} style={{ fontSize: 12, color: token.colorTextSecondary }}>
                          <Space size={4}>
                            <UserOutlined />
                            <span>{activity.actor}</span>
                          </Space>
                          <span>·</span>
                          <Typography.Text
                            type="secondary"
                            style={{ fontSize: 12, fontWeight: 500 }}
                          >
                            {customerName}
                          </Typography.Text>
                          <span>·</span>
                          <Space size={4}>
                            <ClockCircleOutlined />
                            <span>{relativeTime}</span>
                          </Space>
                        </Space>
                      }
                    />
                  </List.Item>
                )
              }}
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            title="Health Insights"
            styles={{ body: { padding: '8px 24px 24px 24px' } }}
          >
            <List
              dataSource={[
                {
                  title: 'Follow-up Reminder',
                  description: 'Four prospects have been idle for over 7 days. Reach out soon to improve conversion.',
                  icon: <ClockCircleOutlined style={{ color: '#faad14' }} />,
                },
                {
                  title: 'Expansion Opportunity',
                  description: 'Atlas Logistics active usage grew 32%. Consider pitching an upgraded plan.',
                  icon: <ArrowUpOutlined style={{ color: '#52c41a' }} />,
                },
                {
                  title: 'Renewal Alert',
                  description: 'Two enterprise contracts expire within 30 days. Prepare renewal strategies.',
                  icon: <DollarOutlined style={{ color: '#1890ff' }} />,
                },
                {
                  title: 'Churn Risk',
                  description: 'One customer showing declining engagement. Proactive check-in recommended.',
                  icon: <FireOutlined style={{ color: '#ff4d4f' }} />,
                },
                {
                  title: 'Training Opportunity',
                  description: 'Three new team members added last week. Schedule onboarding sessions.',
                  icon: <UserOutlined style={{ color: '#722ed1' }} />,
                },
              ]}
              renderItem={item => (
                <List.Item
                  style={{
                    padding: '16px 0',
                    borderBottom: `1px solid ${token.colorBorderSecondary}`,
                  }}
                >
                  <List.Item.Meta
                    avatar={
                      <Avatar
                        size={40}
                        style={{
                          backgroundColor: token.colorBgElevated,
                          border: `1px solid ${token.colorBorderSecondary}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 16,
                        }}
                      >
                        {item.icon}
                      </Avatar>
                    }
                    title={
                      <Typography.Text strong style={{ fontSize: 14 }}>
                        {item.title}
                      </Typography.Text>
                    }
                    description={
                      <Typography.Text
                        type="secondary"
                        style={{ fontSize: 12, lineHeight: 1.5 }}
                      >
                        {item.description}
                      </Typography.Text>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </Space>
  )
}

export default DashboardPage

