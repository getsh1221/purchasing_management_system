# AbStore Design System

This design system provides a set of reusable UI components for the AbStore React Native application. The design is based on the modern UI/UX from the Supplier page, ensuring a consistent look and feel across the application.

## Theme System

The design system is built around a comprehensive theme provider in `ThemeContext.js`, which provides:

- Light/Dark mode support
- Color palette (primary, secondary, text, surface, etc.)
- Typography system
- Spacing system
- Border radius system
- Shadow system
- Animation durations

## Core Components

### AppHeader

A modern header component with support for:
- Title and subtitle
- User avatar
- Custom right components (notifications, actions, etc.)

```jsx
<AppHeader
  title="Store Keeper Portal"
  subtitle="Welcome, User"
  userName="User"
  onProfilePress={() => {}}
  rightComponent={<NotificationBadge />}
/>
```

### StatCard & StatsRow

Components for displaying statistics in a clean, visual way:

```jsx
<StatsRow 
  stats={[
    { 
      value: '5', 
      label: 'Total Items', 
      icon: 'cube', 
      iconColor: '#4285F4',
      iconBackgroundColor: 'rgba(66, 133, 244, 0.15)'
    },
    { 
      value: '2', 
      label: 'Low Stock', 
      icon: 'alert-circle', 
      iconColor: '#DB4437',
      iconBackgroundColor: 'rgba(219, 68, 55, 0.15)'
    }
  ]} 
/>
```

### TabNavigation

Provides a consistent tab navigation system with badge support:

```jsx
<TabNavigation
  tabs={[
    { id: 'inventory', label: 'Inventory', icon: 'cube-outline', badgeCount: 0 },
    { id: 'chats', label: 'Chats', icon: 'chatbubbles-outline', badgeCount: 3 }
  ]}
  activeTab={activeTab}
  onTabChange={setActiveTab}
/>
```

### StatusCard

A versatile card component for displaying items with status indicators:

```jsx
<StatusCard
  id="ITEM-001"
  title="Laptops"
  status="In Stock"
  statusColor="#34C759"
  badges={[{ label: 'Electronics', color: '#007AFF' }]}
  detailItems={[
    { icon: 'cube-outline', text: 'Quantity: 15 units' },
    { icon: 'location-outline', text: 'Location: Warehouse A' }
  ]}
  actions={[
    { icon: 'eye-outline', label: 'View Details', onPress: () => {} }
  ]}
  onPress={() => {}}
/>
```

### EnhancedModal

A flexible modal component with consistent styling:

```jsx
<EnhancedModal
  visible={showModal}
  title="Add New Item"
  icon="add-circle"
  onClose={() => setShowModal(false)}
  footer={
    <View style={{ flexDirection: 'row' }}>
      <Button>Cancel</Button>
      <Button>Save</Button>
    </View>
  }
>
  <Text>Modal content goes here</Text>
</EnhancedModal>
```

### Basic UI Components

- Typography - Text component with support for multiple variants (h1, h2, body, caption, etc.)
- Card - Consistent card component with theme support
- Button - Themed button component with multiple variants
- Input - Themed input component

## Usage Guidelines

1. Import components from the UI index file:
```jsx
import { AppHeader, StatCard, StatsRow, TabNavigation } from '../ui';
```

2. Access the theme using the useTheme hook:
```jsx
const { theme } = useTheme();
```

3. Apply theme colors directly to components:
```jsx
<View style={{ backgroundColor: theme.colors.background }}>
  <Text style={{ color: theme.colors.text }}>Hello World</Text>
</View>
```

4. For screens, use the standard layout pattern:
   - AppHeader at the top
   - StatsRow for metrics dashboard
   - TabNavigation for section navigation
   - Content area with appropriate components
   - Toast notifications when needed

## Best Practices

1. Always use the theme system for colors, spacing, and typography
2. Prefer the pre-built components over custom implementations
3. Maintain consistent spacing using the theme spacing system
4. Follow established design patterns for screen layouts
5. Use StatusCard for list items when appropriate 