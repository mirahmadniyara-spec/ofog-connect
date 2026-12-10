<?php
/**
 * Plugin Name: Ofoq Connect Bridge
 * Description: Adds a configurable, secure HTTPS entry link from an Ofoq Andisheh WordPress site to the Ofoq Connect application.
 * Version: 0.1.0
 * Requires at least: 6.2
 * Requires PHP: 8.0
 * Author: Ofoq Andisheh
 * License: GPL-2.0-or-later
 * Text Domain: ofoq-connect-bridge
 */

if (!defined('ABSPATH')) {
    exit;
}

final class Ofoq_Connect_Bridge {
    private const OPTION = 'ofoq_connect_bridge_app_url';

    public function __construct() {
        add_action('admin_menu', [$this, 'add_settings_page']);
        add_action('admin_init', [$this, 'register_settings']);
        add_shortcode('ofoq_connect', [$this, 'render_shortcode']);
    }

    public function add_settings_page(): void {
        add_options_page(
            __('Ofoq Connect', 'ofoq-connect-bridge'),
            __('Ofoq Connect', 'ofoq-connect-bridge'),
            'manage_options',
            'ofoq-connect-bridge',
            [$this, 'render_settings_page']
        );
    }

    public function register_settings(): void {
        register_setting(
            'ofoq_connect_bridge',
            self::OPTION,
            [
                'type' => 'string',
                'sanitize_callback' => [$this, 'sanitize_app_url'],
                'default' => '',
            ]
        );

        add_settings_section(
            'ofoq_connect_bridge_main',
            __('Application connection', 'ofoq-connect-bridge'),
            function (): void {
                echo '<p>' . esc_html__('Enter the public HTTPS address of the deployed Ofoq Connect web application. Do not enter API credentials or secret keys here.', 'ofoq-connect-bridge') . '</p>';
            },
            'ofoq-connect-bridge'
        );

        add_settings_field(
            self::OPTION,
            __('Application URL', 'ofoq-connect-bridge'),
            [$this, 'render_app_url_field'],
            'ofoq-connect-bridge',
            'ofoq_connect_bridge_main'
        );
    }

    public function sanitize_app_url($value): string {
        $value = is_string($value) ? trim($value) : '';
        if ($value === '') {
            return '';
        }

        $url = esc_url_raw($value, ['https']);
        if (!$url || wp_parse_url($url, PHP_URL_SCHEME) !== 'https' || !wp_http_validate_url($url)) {
            add_settings_error(
                self::OPTION,
                'invalid_https_url',
                __('Please enter a valid public HTTPS application URL.', 'ofoq-connect-bridge')
            );
            return (string) get_option(self::OPTION, '');
        }

        return untrailingslashit($url);
    }

    public function render_app_url_field(): void {
        $value = (string) get_option(self::OPTION, '');
        echo '<input class="regular-text" type="url" inputmode="url" name="' .
            esc_attr(self::OPTION) . '" value="' . esc_attr($value) .
            '" placeholder="https://connect.example.com" />';
        echo '<p class="description">' .
            esc_html__('The application must already be deployed and reachable over HTTPS.', 'ofoq-connect-bridge') .
            '</p>';
    }

    public function render_settings_page(): void {
        if (!current_user_can('manage_options')) {
            return;
        }
        echo '<div class="wrap"><h1>' . esc_html__('Ofoq Connect Bridge', 'ofoq-connect-bridge') . '</h1>';
        echo '<form method="post" action="options.php">';
        settings_fields('ofoq_connect_bridge');
        do_settings_sections('ofoq-connect-bridge');
        submit_button();
        echo '</form></div>';
    }

    public function render_shortcode($atts = []): string {
        $app_url = (string) get_option(self::OPTION, '');
        if ($app_url === '' || wp_parse_url($app_url, PHP_URL_SCHEME) !== 'https') {
            if (current_user_can('manage_options')) {
                return '<p>' . esc_html__('Ofoq Connect is not configured yet. Set its HTTPS application URL under Settings → Ofoq Connect.', 'ofoq-connect-bridge') . '</p>';
            }
            return '';
        }

        $label = isset($atts['label']) && is_string($atts['label'])
            ? sanitize_text_field($atts['label'])
            : __('Enter Ofoq Connect', 'ofoq-connect-bridge');

        return sprintf(
            '<p class="ofoq-connect-bridge"><a class="wp-element-button" href="%1$s" rel="noopener noreferrer">%2$s</a></p>',
            esc_url($app_url),
            esc_html($label)
        );
    }
}

new Ofoq_Connect_Bridge();
