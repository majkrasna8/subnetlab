// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CalculatorPage } from './CalculatorPage'

function setup() {
  const user = userEvent.setup()
  render(<CalculatorPage />)
  const input = screen.getByLabelText('IPv4 or IPv6 address with prefix')
  /** Replaces the text in the main input. */
  const enter = async (text: string) => {
    await user.clear(input)
    await user.type(input, text)
  }
  return { user, enter }
}

/** The <dd> value next to a <dt> label in the results list. */
function resultValue(label: string): string {
  const dt = screen.getByText(label, { selector: 'dt' })
  return dt.nextElementSibling!.firstChild!.textContent!
}

describe('CalculatorPage', () => {
  it('shows results for the example address straight away', () => {
    setup()
    expect(resultValue('Network address')).toBe('192.168.10.64')
    expect(resultValue('Broadcast address')).toBe('192.168.10.127')
    expect(resultValue('Wildcard mask')).toBe('0.0.0.63')
    expect(resultValue('Usable hosts')).toBe('62')
    expect(screen.getByText('Binary breakdown')).toBeInTheDocument()
  })

  it('has a default VLSM list that fits the example network', async () => {
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'VLSM' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('table', { name: 'Split this network' })).toBeInTheDocument()
  })

  it('updates while typing, and accepts a dotted mask', async () => {
    const { enter } = setup()
    await enter('10.20.30.40 255.255.240.0')
    expect(resultValue('Prefix')).toBe('/20')
    expect(resultValue('Network address')).toBe('10.20.16.0')
    expect(resultValue('Usable hosts')).toBe('4,094')
  })

  it('explains /31', async () => {
    const { enter } = setup()
    await enter('10.0.0.0/31')
    expect(screen.getByText(/point-to-point link/)).toBeInTheDocument()
  })

  it('shows a translated error and hides the results for bad input', async () => {
    const { enter } = setup()
    await enter('192.168.1.1')
    expect(screen.getByRole('alert')).toHaveTextContent('The prefix is missing or invalid')
    expect(screen.queryByText('Results')).not.toBeInTheDocument()
  })

  it('shows no error for an empty box', async () => {
    const { user } = setup()
    await user.clear(screen.getByLabelText('IPv4 or IPv6 address with prefix'))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('splits into equal subnets', async () => {
    const { user, enter } = setup()
    await enter('192.168.1.0/24')
    const count = screen.getByLabelText('Number of subnets')
    await user.clear(count)
    await user.type(count, '5')

    expect(screen.getByText(/Borrow 3 bit\(s\): 8 subnets of \/27/)).toBeInTheDocument()
    const rows = within(screen.getByRole('table', { name: 'Split this network' })).getAllByRole('row')
    expect(rows).toHaveLength(1 + 8) // header + 8 subnets
    expect(rows[2]).toHaveTextContent('192.168.1.32/27')
  })

  it('allocates with VLSM', async () => {
    const { user, enter } = setup()
    await enter('192.168.1.0/24')
    await user.click(screen.getByRole('button', { name: 'VLSM' }))
    const list = screen.getByLabelText(/Hosts needed/)
    await user.clear(list)
    await user.type(list, '50, 100, 20, 2')

    // B (100 hosts) is placed first.
    const rows = within(screen.getByRole('table', { name: 'Split this network' })).getAllByRole('row')
    expect(rows[1]).toHaveTextContent('B')
    expect(rows[1]).toHaveTextContent('192.168.1.0/25')
    expect(screen.getByText('28 addresses of the network are still free.')).toBeInTheDocument()

    await user.clear(list)
    await user.type(list, '200, 100')
    expect(screen.getByRole('alert')).toHaveTextContent("don't fit")
  })

  it('shows IPv6 results and the first /64s', async () => {
    const { enter } = setup()
    await enter('2001:db8:abcd:12::1/48')
    expect(resultValue('Network address')).toBe('2001:db8:abcd::/48')
    expect(resultValue('Expanded')).toBe('2001:0db8:abcd:0012:0000:0000:0000:0001')
    expect(resultValue('/64 subnets')).toBe('65,536')
    expect(screen.getByText('2001:db8:abcd:1::/64')).toBeInTheDocument()
    expect(screen.getByText('group 8')).toBeInTheDocument()
  })
})
